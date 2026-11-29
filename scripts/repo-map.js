#!/usr/bin/env node
/**
 * Fast zero-LLM repository mapper & memory status scanner.
 * Lists exported symbols, CommonJS exports, top-level classes, HTTP routes,
 * SQL tables/Prisma models, and active memory files inside a strict char budget.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DEFAULT_BUDGET = Number(process.env.SENIOR_MAP_CHARS || 2400);
const MAX_FILES = 4000;
const SRC_EXT = /\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|php|swift|cs|sql|prisma)$/;
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|\.nuxt|target|migrations|versions|fixtures|tests?|__tests__|spec|history)(\/|$)/;
const SKIP_FILE = /(^|\/)(test_[^/]*|[^/]*(_test|\.test|\.spec|\.gen|\.min|\.d)\.[a-z]+)$/;
const PRIORITY_DIR = /(route|controller|api|schema|model|util|helper|lib|common|shared|service|component|hook|core|middleware)/i;
const IDENTIFIER_NAME = /^(?:type\s+)?(?:[\w$]+\s+as\s+)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)$/;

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

function listSourceFiles(root) {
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
    // Not a git repository or git unavailable; fall back to bounded filesystem walk.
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

  const lines = [];
  if (manifests.length) lines.push(`Manifests: ${manifests.join(', ')}`);
  if (hasGraphify) lines.push('Graphify: graphify-out/graph.json present (query graph before full reads)');
  if (presentMemory.length) lines.push(`Memory: ${presentMemory.join(', ')}`);
  return lines;
}

function buildRepoMap(root = process.cwd(), budget = DEFAULT_BUDGET) {
  const resolvedRoot = path.resolve(root);
  const metaLines = detectMemoryAndGraph(resolvedRoot);

  const files = listSourceFiles(resolvedRoot)
    .filter((f) => SRC_EXT.test(f) && !SKIP_DIR.test(f) && !SKIP_FILE.test(f))
    .slice(0, MAX_FILES)
    .sort((a, b) => (PRIORITY_DIR.test(b) - PRIORITY_DIR.test(a)) || a.localeCompare(b));

  const dirSymbols = new Map();
  for (const rel of files) {
    let text;
    try {
      const abs = path.join(resolvedRoot, rel);
      if (!fs.lstatSync(abs).isFile()) continue;
      text = fs.readFileSync(abs, 'utf8').slice(0, 65536);
    } catch {
      continue;
    }
    const syms = extractSymbols(rel, text);
    if (!syms.length) continue;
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
    const line = `${dir}/: ${names.slice(0, 25).join(', ')}${suffix}`;
    if (used + line.length > budget) {
      omittedDirs++;
      continue;
    }
    lines.push(line);
    used += line.length + 1;
  }

  if (!lines.length) {
    return 'Repo map: no indexed source symbols or manifests found in target directory.';
  }

  const header = 'Codebase map (reuse existing exports/routes/tables before writing new code; read target lines only when needed):';
  const footer = omittedDirs ? `\n(${omittedDirs} additional folders omitted to stay within token budget)` : '';
  return `${header}\n${lines.join('\n')}${footer}`;
}

module.exports = { buildRepoMap, extractSymbols, detectMemoryAndGraph, listSourceFiles, MEMORY_FILES };

if (require.main === module) {
  const target = process.argv[2] || process.cwd();
  process.stdout.write(buildRepoMap(target) + '\n');
}
