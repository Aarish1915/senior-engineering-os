#!/usr/bin/env node
/**
 * Zero-LLM static pre-audit scanner (`senior-skills scan`).
 * Flags high-signal security, data-integrity, hygiene, and structural risks
 * with exact file:line pointers before an agent spends tokens reading files.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { listSourceFiles } = require('./repo-map');

const CODE_EXT = /\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|php|swift|cs|sql|ya?ml)$|(?:^|\/)Dockerfile(?:\.[^/]+)?$/i;
const SKIP_SCAN = /(^|\/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|history|tests?|__tests__)(\/|$)/;
const SKIP_TEST_FILE = /(^|\/)(test_[^/]*|[^/]*(_test|\.test|\.spec)\.[a-z]+|scripts\/verify\.mjs|evals\/grade\.mjs)$/;
const SERVER_PATH = /(route|controller|service|server|api|handler|middleware|worker|job)/i;
const AUTH_PATH = /(auth|token|otp|session|password|secret|reset|crypto|login|signup)/i;
const PY_EXT = /\.py$/i;
const GO_EXT = /\.go$/i;
const JS_TS_EXT = /\.(js|jsx|mjs|cjs|ts|tsx)$/i;
const DOCKER_CI_EXT = /(?:^|\/)Dockerfile(?:\.[^/]+)?$|\.ya?ml$/i;

const RULES = [
  {
    id: 'HARDCODED_SECRET',
    severity: 'P0',
    message: 'Possible hardcoded API key or private key header',
    regex: new RegExp('(?:sk-(?:live|proj|test)-[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA|EC|OPENSSH|PRIVATE) KEY-----)'),
  },
  {
    id: 'SQL_INTERPOLATION',
    severity: 'P0',
    message: 'Possible raw SQL string interpolation/concatenation (use parameterized queries)',
    regex: new RegExp('`[^`]*\\b(?:SELECT|INSERT|UPDATE|DELETE)\\b[^`]*\\$\\{|\\b(?:SELECT|INSERT|UPDATE|DELETE)\\b[^\\n;]*\\+\\s*(?:req|params|query|body|input|id)\\b', 'i'),
  },
  {
    id: 'PY_SHELL_TRUE',
    severity: 'P0',
    message: 'Python subprocess with shell=True enables command injection (use list args + shell=False)',
    regex: /\bsubprocess\.(?:run|Popen|call|check_output|check_call)\([^)]*shell\s*=\s*True/,
    fileFilter: (rel) => PY_EXT.test(rel),
  },
  {
    id: 'PY_UNSAFE_DESERIALIZE',
    severity: 'P0',
    message: 'Unsafe Python deserialization (pickle.loads or yaml.load without SafeLoader)',
    regex: /\bpickle\.loads?\s*\(|\byaml\.load\s*\(/,
    fileFilter: (rel, line) => PY_EXT.test(rel) && !/SafeLoader|CSafeLoader/.test(line),
  },
  {
    id: 'PY_SQL_FSTRING',
    severity: 'P0',
    message: 'Possible Python SQL f-string interpolation (use parameterized cursor placeholders)',
    regex: /execute\(\s*f["'][^"']*\b(?:SELECT|INSERT|UPDATE|DELETE)\b/i,
    fileFilter: (rel) => PY_EXT.test(rel),
  },
  {
    id: 'GO_SQL_SPRINTF',
    severity: 'P0',
    message: 'Possible Go SQL fmt.Sprintf interpolation (use $1/? parameterized query args)',
    regex: /fmt\.Sprintf\(\s*["'][^"']*\b(?:SELECT|INSERT|UPDATE|DELETE)\b/i,
    fileFilter: (rel) => GO_EXT.test(rel),
  },
  {
    id: 'GO_HTTP_NO_TIMEOUT',
    severity: 'P1',
    message: 'http.ListenAndServe uses default server without Read/Write timeouts (use http.Server)',
    regex: /\bhttp\.ListenAndServe\s*\(/,
    fileFilter: (rel) => GO_EXT.test(rel),
  },
  {
    id: 'NEXT_PUBLIC_SECRET',
    severity: 'P0',
    message: 'Secret-like env name prefixed with NEXT_PUBLIC_ exposes it to browser bundles',
    regex: /\bNEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|PRIVATE|TOKEN|PASSWORD|API_KEY|SERVICE_ROLE)\b/,
    fileFilter: (rel) => JS_TS_EXT.test(rel),
  },
  {
    id: 'DOCKER_CHMOD_777',
    severity: 'P1',
    message: 'Overly permissive chmod 777 in container/CI config (apply least privilege)',
    regex: /\bchmod\s+(?:-R\s+)?777\b/,
    fileFilter: (rel) => DOCKER_CI_EXT.test(rel),
  },
  {
    id: 'DOCKER_LATEST_TAG',
    severity: 'P2',
    message: 'Unpinned :latest Docker base image hurts reproducibility (pin version or digest)',
    regex: /^FROM\s+[^\s:@]+:latest\b/i,
    fileFilter: (rel) => /(?:^|\/)Dockerfile(?:\.[^/]+)?$/i.test(rel),
  },
  {
    id: 'LOCALSTORAGE_TOKEN',
    severity: 'P0',
    message: 'Auth/session token stored in localStorage is vulnerable to XSS theft (prefer HttpOnly cookie)',
    regex: /localStorage\.setItem\s*\(\s*['"`][^'"`]*(?:token|jwt|auth|session|secret|password)[^'"`]*['"`]/i,
    fileFilter: (rel) => JS_TS_EXT.test(rel),
  },
  {
    id: 'UNSAFE_HTML_EVAL',
    severity: 'P0',
    message: 'Unsafe DOM HTML sink or dynamic code execution (verify sanitization)',
    regex: new RegExp('(?:dangerouslySetInnerHTML|\\.innerHTML\\s*=|v-html\\s*=|\\beval\\s*\\(|new\\s+Function\\s*\\()'),
  },
  {
    id: 'SILENT_CATCH',
    severity: 'P1',
    message: 'Silent empty catch/except block swallows failures without logging or returning',
    regex: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}|except[^:\n]*:\s*pass\b/,
  },
  {
    id: 'WEAK_RANDOM_AUTH',
    severity: 'P1',
    message: 'Non-cryptographic Math.random() near auth/token/secret logic (use crypto.randomBytes/randomUUID)',
    regex: /\bMath\.random\s*\(/,
    fileFilter: (rel, line) => AUTH_PATH.test(rel) || AUTH_PATH.test(line),
  },
  {
    id: 'SERVER_CONSOLE_LOG',
    severity: 'P2',
    message: 'console.log in server/API path (prefer structured JSON logger)',
    regex: /\bconsole\.log\s*\(/,
    fileFilter: (rel) => SERVER_PATH.test(rel) && !/(^|\/)(bin|scripts|cli)\//i.test(rel),
  },
];

function checkProjectHygiene(root, findings) {
  const gitignorePath = path.join(root, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    findings.push({ severity: 'P1', rule: 'MISSING_GITIGNORE', location: '.gitignore:1', detail: 'Missing .gitignore file' });
  } else {
    const gi = fs.readFileSync(gitignorePath, 'utf8');
    if (!gi.includes('.env')) {
      findings.push({ severity: 'P1', rule: 'GITIGNORE_ENV', location: '.gitignore:1', detail: '.gitignore does not exclude .env files' });
    }
  }

  if (fs.existsSync(path.join(root, '.env'))) {
    findings.push({ severity: 'P1', rule: 'DOTENV_PRESENT', location: '.env:1', detail: '.env file exists in root — verify it is NOT tracked by git' });
  }

  const pkgPath = path.join(root, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8').replace(/^\uFEFF/, ''));
      const depCount = Object.keys(pkg.dependencies || {}).length + Object.keys(pkg.devDependencies || {}).length;
      const hasLock = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lockb'].some((l) => fs.existsSync(path.join(root, l)));
      if (depCount > 0 && !hasLock) {
        findings.push({ severity: 'P2', rule: 'MISSING_LOCKFILE', location: 'package.json:1', detail: 'Dependencies declared without a lockfile (reproducibility & supply-chain risk)' });
      }
      if (!pkg.scripts || (!pkg.scripts.test && !pkg.scripts.verify)) {
        findings.push({ severity: 'P2', rule: 'MISSING_TEST_SCRIPT', location: 'package.json:1', detail: 'No test or verify script configured in package.json' });
      }
    } catch {
      findings.push({ severity: 'P1', rule: 'INVALID_PACKAGE_JSON', location: 'package.json:1', detail: 'Malformed JSON in package.json' });
    }
  }
}

function scanText(rel, text) {
  const fileFindings = [];
  const lines = text.split(/\r?\n/);
  if (lines.length > 500) {
    fileFindings.push({
      severity: 'P2',
      rule: 'GOD_FILE',
      location: `${rel}:1`,
      detail: `Large monolithic file (${lines.length} lines > 500) — consider splitting by responsibility`,
    });
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of RULES) {
      if (!rule.regex.test(line)) continue;
      if (rule.fileFilter && !rule.fileFilter(rel, line)) continue;
      fileFindings.push({
        severity: rule.severity,
        rule: rule.id,
        location: `${rel}:${i + 1}`,
        detail: rule.message,
      });
    }
  }
  return fileFindings;
}

function scanRepo(root = process.cwd(), options = {}) {
  const resolvedRoot = path.resolve(root);
  const findings = [];
  const includeFixtures = Boolean(options.includeFixtures) || /evals[\\/]fixtures/i.test(resolvedRoot);
  const changedOnly = Boolean(options.changedOnly);

  if (!changedOnly) {
    checkProjectHygiene(resolvedRoot, findings);
  }

  let candidateFiles;
  if (changedOnly) {
    if (options.gitSnapshot && Array.isArray(options.gitSnapshot.dirtyFiles)) {
      candidateFiles = options.gitSnapshot.dirtyFiles;
    } else {
      try {
        const { execFileSync } = require('child_process');
        candidateFiles = execFileSync('git', ['status', '--short'], { cwd: resolvedRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
          .split(/\r?\n/)
          .filter(Boolean)
          .map((l) => l.slice(3).trim().replace(/^"(.*)"$/, '$1').replace(/\\/g, '/'));
      } catch {
        candidateFiles = [];
      }
    }
  } else {
    candidateFiles = listSourceFiles(resolvedRoot, options.gitSnapshot || null);
  }

  const files = candidateFiles.filter((rel) => {
    if (!CODE_EXT.test(rel)) return false;
    if (SKIP_SCAN.test(rel)) return false;
    if (!options.includeTests && SKIP_TEST_FILE.test(rel)) return false;
    if (!includeFixtures && /(^|\/)evals\/fixtures(\/|$)/.test(rel)) return false;
    if (rel.endsWith('scripts/repo-audit-scanner.js')) return false;
    return true;
  });

  for (const rel of files) {
    let text;
    try {
      const abs = path.join(resolvedRoot, rel);
      if (!fs.lstatSync(abs).isFile()) continue;
      text = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    findings.push(...scanText(rel, text));
  }

  const order = { P0: 0, P1: 1, P2: 2 };
  findings.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9) || a.location.localeCompare(b.location));
  return { root: resolvedRoot, filesScanned: files.length, findings };
}

function formatScanReport(result) {
  const { filesScanned, findings } = result;
  if (findings.length === 0) {
    return `Static Pre-Scan (${filesScanned} source files): 0 static traps detected. (Note: semantic/logic/auth bugs still require manual specialist audit.)`;
  }
  const counts = findings.reduce((acc, f) => { acc[f.severity] = (acc[f.severity] || 0) + 1; return acc; }, {});
  const summary = `Static Pre-Scan (${filesScanned} files): ${findings.length} hits [P0:${counts.P0 || 0}, P1:${counts.P1 || 0}, P2:${counts.P2 || 0}]`;
  const lines = findings.slice(0, 40).map((f) => `- [${f.severity}] ${f.location} (${f.rule}): ${f.detail}`);
  const extra = findings.length > 40 ? `\n... (${findings.length - 40} additional findings omitted)` : '';
  return `${summary}\n${lines.join('\n')}${extra}\nNote: Verify each hit in source before editing; regex hints do not replace logic/auth review.`;
}

module.exports = { scanRepo, scanText, formatScanReport };

if (require.main === module) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const changedOnly = args.includes('--changed');
  const target = args.find((a) => !a.startsWith('--')) || process.cwd();
  const res = scanRepo(target, { changedOnly });
  process.stdout.write((asJson ? JSON.stringify(res, null, 2) : formatScanReport(res)) + '\n');
}
