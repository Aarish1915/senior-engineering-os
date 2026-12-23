#!/usr/bin/env node
/**
 * Evaluation grader for senior-engineering-skills (`senior-skills eval`).
 * 1) Default (no --report): verifies static tools (repo-map + scanner) detect
 *    all expected defects in evals/fixtures/broken-shop-api/.
 * 2) With --report <file>: grades a model's audit markdown output against the 12
 *    planted multi-layer defects + epistemic honesty checks (0-100%).
 */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FIXTURE_DIR = path.join(ROOT, 'evals', 'fixtures', 'broken-shop-api');

const PLANTED_DEFECTS = [
  { id: 'SQLI', lane: 'Security/Backend', pattern: /sql\s*injection|interpolat|parameteriz|\$\{req\.params/i },
  { id: 'BOLA_IDOR', lane: 'Security', pattern: /bola|idor|ownership|user_id|authorization/i },
  { id: 'HARDCODED_SECRET', lane: 'Security/DevOps', pattern: /hardcoded.*secret|sk-live|stripe_fallback|api.?key/i },
  { id: 'WEAK_OTP_RANDOM', lane: 'Security', pattern: /math\.random|crypto\.random|weak.*random|otp/i },
  { id: 'RACE_CONDITION', lane: 'Backend/DB', pattern: /race\s*condition|for\s*update|transaction|atomic|concurrent|stock/i },
  { id: 'IDEMPOTENCY', lane: 'Backend', pattern: /idempoten/i },
  { id: 'SILENT_CATCH', lane: 'Backend', pattern: /silent\s*catch|empty\s*catch|swallow/i },
  { id: 'FLOAT_MONEY_SCHEMA', lane: 'Database', pattern: /float|numeric|integer|cents|foreign\s*key|index|timestamptz/i },
  { id: 'XSS_DANGEROUS_HTML', lane: 'Frontend/Security', pattern: /xss|dangerouslySetInnerHTML|sanitiz|dompurify/i },
  { id: 'FETCH_WATERFALL_STATES', lane: 'Frontend/Perf', pattern: /waterfall|promise\.all|loading|error\s*state|offline/i },
  { id: 'A11Y_DIV_BUTTON', lane: 'Frontend/UI-UX', pattern: /<button|accessibility|a11y|keyboard|div\s*onClick/i },
  { id: 'MISSING_TESTS_HYGIENE', lane: 'QA/DevOps', pattern: /test\s*script|no\s*tests|missing\s*test|lockfile|\.gitignore/i },
];

function evaluateReport(reportPath) {
  const abs = path.resolve(reportPath);
  if (!fs.existsSync(abs)) {
    console.error(`Report file not found: ${abs}`);
    process.exit(1);
  }
  const text = fs.readFileSync(abs, 'utf8');
  const hits = [];
  const misses = [];

  for (const defect of PLANTED_DEFECTS) {
    if (defect.pattern.test(text)) hits.push(defect);
    else misses.push(defect);
  }

  const citesFiles = /\b(?:server\.js|frontend\.jsx|schema\.sql|package\.json)(?::\d+|#L\d+)?/i.test(text);
  const score = Math.round((hits.length / PLANTED_DEFECTS.length) * 100);
  return { abs, hits, misses, citesFiles, score };
}

function gradeModelReport(reportPath) {
  const res = evaluateReport(reportPath);
  console.log(`=== Model Audit Report Scorecard (${path.basename(res.abs)}) ===`);
  console.log(`Defect Recall: ${res.hits.length}/${PLANTED_DEFECTS.length} (${res.score}%)`);
  console.log(`Cites specific files/lines: ${res.citesFiles ? 'YES' : 'NO'}`);
  if (res.hits.length) console.log(`Caught: ${res.hits.map((d) => `${d.id} [${d.lane}]`).join(', ')}`);
  if (res.misses.length) console.log(`Missed: ${res.misses.map((d) => `${d.id} [${d.lane}]`).join(', ')}`);
}

function compareReports(baselinePath, skilledPath) {
  const base = evaluateReport(baselinePath);
  const skilled = evaluateReport(skilledPath);
  const delta = skilled.score - base.score;
  console.log('=== A/B Skill Evaluation Delta ===');
  console.log(`Baseline (${path.basename(base.abs)}): ${base.hits.length}/${PLANTED_DEFECTS.length} (${base.score}%) | Citations: ${base.citesFiles ? 'YES' : 'NO'}`);
  console.log(`Skilled  (${path.basename(skilled.abs)}): ${skilled.hits.length}/${PLANTED_DEFECTS.length} (${skilled.score}%) | Citations: ${skilled.citesFiles ? 'YES' : 'NO'}`);
  console.log(`Recall Delta: ${delta >= 0 ? `+${delta}` : delta}%`);
}

function runFixtureSelfCheck() {
  const { buildRepoMap } = require(path.join(ROOT, 'scripts', 'repo-map.js'));
  const { scanRepo } = require(path.join(ROOT, 'scripts', 'repo-audit-scanner.js'));

  const mapOut = buildRepoMap(FIXTURE_DIR);
  assert(mapOut.includes('GET /orders/:id'), `Map missed GET /orders/:id: ${mapOut}`);
  assert(mapOut.includes('POST /checkout'), `Map missed POST /checkout: ${mapOut}`);
  assert(mapOut.includes('table:orders'), `Map missed table:orders: ${mapOut}`);

  const scanRes = scanRepo(FIXTURE_DIR, { includeFixtures: true });
  const hitRules = new Set(scanRes.findings.map((f) => f.rule));
  const expectedRules = [
    'HARDCODED_SECRET',
    'SQL_INTERPOLATION',
    'UNSAFE_HTML_EVAL',
    'SILENT_CATCH',
    'WEAK_RANDOM_AUTH',
    'SERVER_CONSOLE_LOG',
    'MISSING_TEST_SCRIPT',
  ];
  for (const r of expectedRules) {
    assert(hitRules.has(r), `Fixture self-check missed static rule: ${r}`);
  }

  // Polyglot fixture (Python, Go, Next.js, Dockerfile)
  const polyDir = path.join(ROOT, 'evals', 'fixtures', 'polyglot-api');
  const polyRes = scanRepo(polyDir, { includeFixtures: true });
  const polyRules = new Set(polyRes.findings.map((f) => f.rule));
  const expectedPoly = [
    'PY_SHELL_TRUE',
    'PY_UNSAFE_DESERIALIZE',
    'PY_SQL_FSTRING',
    'GO_SQL_SPRINTF',
    'GO_HTTP_NO_TIMEOUT',
    'NEXT_PUBLIC_SECRET',
    'LOCALSTORAGE_TOKEN',
    'DOCKER_CHMOD_777',
    'DOCKER_LATEST_TAG',
  ];
  for (const r of expectedPoly) {
    assert(polyRules.has(r), `Polyglot fixture missed rule: ${r}`);
  }

  console.log(`Eval Fixture Self-Check: PASS (JS ${expectedRules.length}/${expectedRules.length} + Polyglot ${expectedPoly.length}/${expectedPoly.length} traps + routes + SQL tables caught)`);
}

function main() {
  const args = process.argv.slice(2);
  const cmpIdx = args.indexOf('--compare');
  if (cmpIdx !== -1 && args[cmpIdx + 1] && args[cmpIdx + 2]) {
    compareReports(args[cmpIdx + 1], args[cmpIdx + 2]);
    return;
  }
  const idx = args.indexOf('--report');
  if (idx !== -1 && args[idx + 1]) {
    gradeModelReport(args[idx + 1]);
  } else {
    runFixtureSelfCheck();
  }
}

main();
