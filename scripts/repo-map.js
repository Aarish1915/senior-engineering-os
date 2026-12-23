#!/usr/bin/env node
/**
 * Zero-LLM repository mapper & memory status scanner (v3).
 * - Direct .git/HEAD read (zero extra git subprocess on warm cache checks)
 * - Accepts shared gitSnapshot from SessionStart to eliminate redundant git spawns
 * - Lightweight Aider-style import-hub ranking + dirty-dir priority inside char budget
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const CACHE_VERSION = 3;
const DEFAULT_BUDGET = Number(process.env.SENIOR_MAP_CHARS || 2400);
const MAX_FILES = 4000;
const SRC_EXT = /\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|php|swift|cs|sql|prisma)$/;
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|\.nuxt|target|migrations|versions|fixtures|tests?|__tests__|spec|history)(\/|$)/;
const SKIP_FILE = /(^|\/)(test_[^/]*|[^/]*(_test|\.test|\.spec|\.gen|\.min|\.d)\.[a-z]+)$/;
const PRIORITY_DIR = /(route|controller|api|schema|model|util|helper|lib|common|shared|service|component|hook|core|middleware)/i;
const IDENTIFIER_NAME = /^(?:type\s+)?(?:[\w$]+\s+as\s+)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)$/;
const IMPORT_REF_RE = /(?:require\(\s*['"`]\.[^'"`]*?([A-Za-z0-9_-]+)(?:\.[a-z]+)?['"`]\s*\)|from\s+['"`]\.[^'"`]*?([A-Za-z0-9_-]+)(?:\.[a-z]+)?['"`])/g;

const PATTERNS = {
  py: [/^(?:async\s+)?def\s+([A-Za-z]\w*)/gm, /^class\s+([A-Za-z]\w*)/gm],
  js: [
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm,
    /^export\s*\{([^}]*)\}/gm,
    /^module\.exports\s*=\s*(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)/gm,
    /module\.exports\s*=\s*\{([^}]*)\}/gm,
    /^(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=/gm,
    /^class\s+([A-Za-z_$][\w$]*)/gm,
  ],
  go: [/^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)/gm, /^type\s+([A-Z]\w*)/gm],
  rs: [/^pub\s+(?:async\s+)?(?:fn|struct|enum|trait|type)\s+(\w+)/gm],
  rb: [/^\s*(?:def|class|module)\s+([A-Za-z][\w.]*)/gm],
  jvm: [/^\s*(?:public\s+)?(?:static\s+)?(?:final\s+)?(?:class|interface|enum|record)\s+(\w+)/gm],
  sql: [/CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+(?:["`\[]?[\w]+["`\]]?\.)?["`\[]?([A-Za-z_]\w*)/gi],
  prisma: [/^\s*model\s+([A-Za-z_]\w*)\s*\{/gm],
};

const ROUTE_PATTERNS = {
  js: /\b(?:app|router|fastify|server)\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/gi,
  py: /@(?:app|router|bp|blueprint)\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/gi,
};

const EXT_TO_LANG = {
  py: 'py',
  js: 'js', jsx: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js',
  go: 'go',
  rs: 'rs',
  rb: 'rb',
  java: 'jvm', kt: 'jvm', swift: 'jvm', cs: 'jvm', php: 'jvm',
  sql: 'sql',
  prisma: 'prisma',
};

const MEMORY_FILES = [
  'AGENTS.md',
  'GOAL.md',
  'FIRST_PLAN.md',
  'CURRENT_PLAN.md',
  'FUTURE_PLAN.md',
  'STATE.md',
  'DECISIONS.md',
  'MISTAKES.md',
  'LESSONS_LEARNED.md',
];

function shortHash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 12);
}

function readGitHeadDirect(root) {
  try {
    const headPath = path.join(root, '.git', 'HEAD');
    if (!fs.existsSync(headPath)) return null;
    const content = fs.readFileSync(headPath, 'utf8').trim();
    if (content.startsWith('ref:')) {
      const refRel = content.slice(4).trim();
      const refFile = path.join(root, '.git', refRel);
      if (fs.existsSync(refFile)) return fs.readFileSync(refFile, 'utf8').trim();
      const packed = path.join(root, '.git', 'packed-refs');
      if (fs.existsSync(packed)) {
        for (const line of fs.readFileSync(packed, 'utf8').split(/\r?\n/)) {
          if (line.endsWith(` ${refRel}`)) return line.split(/\s+/)[0];
        }
      }
      return null;
    }
    return /^[0-9a-f]{40}$/i.test(content) ? content : null;
  } catch {
    return null;
  }
}

function getGitState(root) {
  const head = readGitHeadDirect(root);
  if (!head) return { isGit: false, head: '', statusHash: '', dirtyDirs: new Set(), dirtyFiles: [] };
  try {
    const statusRaw = execFileSync('git', ['status', '--short'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    });
    const dirtyFiles = statusRaw
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => line.slice(3).trim().replace(/^"(.*)"$/, '$1').replace(/\\/g, '/'));
    const dirtyDirs = new Set(dirtyFiles.map((f) => (path.dirname(f) === '.' ? '.' : path.dirname(f))));
    return { isGit: true, head, statusHash: shortHash(statusRaw), dirtyDirs, dirtyFiles };
  } catch {
    return { isGit: false, head: '', statusHash: '', dirtyDirs: new Set(), dirtyFiles: [] };
  }
}

function detectStackAndVerify(root) {
  const tags = [];
  let verifyCmd = null;

  const pkgPath = path.join(root, 'package.json');
  if (fs.existsSync(pkgPath)) {
    tags.push('Node.js');
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8').replace(/^\uFEFF/, ''));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (allDeps.next) tags.push('Next.js');
      else if (allDeps.react) tags.push('React');
      if (allDeps.express || allDeps.fastify || allDeps['@nestjs/core']) tags.push('API');
      if (allDeps.prisma || allDeps['drizzle-orm'] || allDeps.pg) tags.push('DB');
      if (pkg.scripts?.verify) verifyCmd = 'npm run verify';
      else if (pkg.scripts?.test && !String(pkg.scripts.test).includes('no test specified')) verifyCmd = 'npm test';
      else if (pkg.scripts?.build) verifyCmd = 'npm run build';
    } catch {
      // Ignore malformed package.json here; scanner reports it explicitly.
    }
  }

  if (!verifyCmd && fs.existsSync(path.join(root, 'scripts', 'verify.mjs'))) verifyCmd = 'node scripts/verify.mjs';
  if (fs.existsSync(path.join(root, 'pyproject.toml')) || fs.existsSync(path.join(root, 'requirements.txt'))) {
    tags.push('Python');
    if (!verifyCmd) verifyCmd = 'pytest';
  }
  if (fs.existsSync(path.join(root, 'go.mod'))) {
    tags.push('Go');
    if (!verifyCmd) verifyCmd = 'go test ./...';
  }
  if (fs.existsSync(path.join(root, 'Cargo.toml'))) {
    tags.push('Rust');
    if (!verifyCmd) verifyCmd = 'cargo test';
  }

  return { stack: tags.length ? [...new Set(tags)].join('/') : 'Unknown', verifyCmd };
}

function listSourceFiles(root, gitSnapshot = null) {
  if (gitSnapshot && Array.isArray(gitSnapshot.trackedFiles) && gitSnapshot.trackedFiles.length > 0) {
    return gitSnapshot.trackedFiles.slice(0, MAX_FILES * 4);
  }
  try {
    const tracked = execFileSync('git', ['ls-files'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2500,
      maxBuffer: 32 * 1024 * 1024,
    })
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(0, MAX_FILES * 4);
    if (tracked.length > 0) return tracked;
  } catch {
    // Fall back to bounded filesystem walk.
  }

  const out = [];
  function walk(dir, depth) {
    if (depth > 6 || out.length > MAX_FILES * 4) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.name.startsWith('.') && ent.name !== '.github') continue;
      const abs = path.join(dir, ent.name);
      const rel = path.relative(root, abs).replace(/\\/g, '/');
      if (ent.isDirectory()) {
        if (!SKIP_DIR.test(rel + '/')) walk(abs, depth + 1);
      } else {
        out.push(rel);
      }
    }
  }
  walk(root, 0);
  return out;
}

function extractSymbols(filePath, content) {
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const lang = EXT_TO_LANG[ext];
  const symbols = [];
  const addSym = (val) => {
    if (val && !symbols.includes(val)) symbols.push(val);
  };

  for (const regex of PATTERNS[lang] || []) {
    for (const match of content.matchAll(regex)) {
      const parts = match[1].split(',');
      for (const raw of parts) {
        const cleaned = (raw.trim().match(IDENTIFIER_NAME) || [])[1];
        if (cleaned && !cleaned.startsWith('_')) {
          addSym(lang === 'sql' || lang === 'prisma' ? `table:${cleaned}` : cleaned);
        }
      }
    }
  }

  const routeRegex = ROUTE_PATTERNS[lang];
  if (routeRegex) {
    for (const m of content.matchAll(routeRegex)) {
      addSym(`${m[1].toUpperCase()} ${m[2]}`);
    }
  }

  return symbols;
}

function detectMemoryAndGraph(root) {
  const presentMemory = MEMORY_FILES.filter((f) => fs.existsSync(path.join(root, f)));
  const hasGraphify = fs.existsSync(path.join(root, 'graphify-out', 'graph.json'));
  const manifests = ['package.json', 'pyproject.toml', 'requirements.txt', 'go.mod', 'Cargo.toml']
    .filter((f) => fs.existsSync(path.join(root, f)));
  const { stack, verifyCmd } = detectStackAndVerify(root);

  const lines = [`Stack: ${stack}${verifyCmd ? ` | Verify: ${verifyCmd}` : ''}`];
  if (manifests.length) lines.push(`Manifests: ${manifests.join(', ')}`);
  if (hasGraphify) lines.push('Graphify: graphify-out/graph.json present');
  if (presentMemory.length) lines.push(`Memory: ${presentMemory.join(', ')}`);
  return lines;
}

function getCacheFilePath(resolvedRoot) {
  return path.join(os.tmpdir(), `senior-skills-map-${shortHash(resolvedRoot)}.json`);
}

function buildRepoMap(root = process.cwd(), budget = DEFAULT_BUDGET, options = {}) {
  const resolvedRoot = path.resolve(root);
  const gitState = options.gitSnapshot && typeof options.gitSnapshot === 'object'
    ? options.gitSnapshot
    : getGitState(resolvedRoot);
  const useCache = gitState.isGit && !options.noCache && process.env.SENIOR_MAP_NO_CACHE !== '1';
  const cacheKey = `${CACHE_VERSION}|${gitState.head}|${gitState.statusHash}|${budget}`;
  const cacheFile = getCacheFilePath(resolvedRoot);

  if (useCache) {
    try {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (cached.key === cacheKey && typeof cached.output === 'string') {
        return cached.output;
      }
    } catch {
      // Cache miss or corrupt; rebuild cleanly.
    }
  }

  const metaLines = detectMemoryAndGraph(resolvedRoot);
  const rawFiles = listSourceFiles(resolvedRoot, gitState);
  const combinedFiles = [...new Set([...rawFiles, ...(gitState.dirtyFiles || [])])];

  const candidates = combinedFiles
    .filter((f) => SRC_EXT.test(f) && !SKIP_DIR.test(f) && !SKIP_FILE.test(f))
    .slice(0, MAX_FILES);

  // Read snippets once to extract both symbols & import-centrality counts
  const fileData = [];
  const importCounts = new Map();
  for (const rel of candidates) {
    let text;
    try {
      const abs = path.join(resolvedRoot, rel);
      if (!fs.lstatSync(abs).isFile()) continue;
      text = fs.readFileSync(abs, 'utf8').slice(0, 65536);
    } catch {
      continue;
    }
    const syms = extractSymbols(rel, text);
    for (const m of text.matchAll(IMPORT_REF_RE)) {
      const refName = m[1] || m[2];
      if (refName) importCounts.set(refName, (importCounts.get(refName) || 0) + 1);
    }
    if (syms.length) fileData.push({ rel, syms });
  }

  const isDirtyDir = (filePath) => {
    const dir = path.dirname(filePath) === '.' ? '.' : path.dirname(filePath);
    return gitState.dirtyDirs && gitState.dirtyDirs.has(dir);
  };
  const hubScore = (rel) => importCounts.get(path.basename(rel, path.extname(rel))) || 0;

  fileData.sort((a, b) =>
    (isDirtyDir(b.rel) - isDirtyDir(a.rel)) ||
    (hubScore(b.rel) - hubScore(a.rel)) ||
    (PRIORITY_DIR.test(b.rel) - PRIORITY_DIR.test(a.rel)) ||
    a.rel.localeCompare(b.rel)
  );

  const dirSymbols = new Map();
  for (const { rel, syms } of fileData) {
    const dir = path.dirname(rel) === '.' ? '.' : path.dirname(rel);
    if (!dirSymbols.has(dir)) dirSymbols.set(dir, []);
    dirSymbols.get(dir).push(syms);
  }

  const lines = [...metaLines];
  let used = lines.reduce((acc, l) => acc + l.length + 1, 0);
  let omittedDirs = 0;

  for (const [dir, perFile] of dirSymbols) {
    const capPerFile = perFile.length > 8 ? 2 : 5;
    const names = [...new Set(perFile.flatMap((list) => list.slice(0, capPerFile)))];
    const suffix = names.length > 25 ? ', ...' : '';
    const dirtyTag = gitState.dirtyDirs && gitState.dirtyDirs.has(dir) ? ' [modified]' : '';
    const line = `${dir}/${dirtyTag}: ${names.slice(0, 25).join(', ')}${suffix}`;
    if (used + line.length > budget) {
      omittedDirs++;
      continue;
    }
    lines.push(line);
    used += line.length + 1;
  }

  let output;
  if (lines.length <= 1 && !fileData.length) {
    output = 'Repo map: no indexed source symbols or manifests found.';
  } else {
    const header = 'Codebase map (reuse exports/routes/tables; read target lines only):';
    const footer = omittedDirs ? `\n(${omittedDirs} folders omitted for token budget)` : '';
    output = `${header}\n${lines.join('\n')}${footer}`;
  }

  if (useCache) {
    try {
      fs.writeFileSync(cacheFile, JSON.stringify({ key: cacheKey, output }), 'utf8');
    } catch {
      // Cache write failure is non-fatal.
    }
  }

  return output;
}

module.exports = {
  buildRepoMap,
  extractSymbols,
  detectMemoryAndGraph,
  detectStackAndVerify,
  listSourceFiles,
  MEMORY_FILES,
};

if (require.main === module) {
  const target = process.argv[2] || process.cwd();
  process.stdout.write(buildRepoMap(target) + '\n');
}
