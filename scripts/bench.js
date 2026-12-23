#!/usr/bin/env node
/**
 * Multi-parameter benchmark harness for senior-engineering-os (`senior-skills bench`).
 * Measures exact reproducible metrics across 8 dimensions:
 *   1. Always-on skill metadata tokens (77 skills)
 *   2. Total & top-12 skill body tokens
 *   3. 30-turn simulated hook injection tokens & re-anchor count
 *   4. Hook cold latency (SessionStart, PreInvocation, PreToolUse, PostToolUse, Stop)
 *   5. repo-map.js cold/warm latency & output chars
 *   6. 24-prompt labeled router accuracy & false-positive rate
 *   7. fast-find.js localization latency, tokens & top-5 recall (once present)
 *   8. log-prune.js compression ratio on a 300-line failing log (once present)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

const ROUTER_PROBES = [
  // Should SKIP / NOT inject heavy coding roles (false-positive guard)
  { prompt: 'ok', expectSkip: true, label: 'trivial' },
  { prompt: 'thanks, looks good!', expectSkip: true, label: 'trivial' },
  { prompt: 'check online research like harness official do /browser /plan', expectNotSkills: ['senior-frontend-engineer', 'ui-ux-laws'], label: 'meta-research-slash' },
  { prompt: 'explain how JWT works conceptually', expectNotSkills: ['senior-database-engineer', 'database-mastery'], expectConceptualOrSkip: true, label: 'conceptual-qa' },
  { prompt: 'what is the difference between REST and GraphQL?', expectNotSkills: ['senior-database-engineer', 'senior-security-engineer'], expectConceptualOrSkip: true, label: 'conceptual-qa' },
  { prompt: 'here are my GitHub Traffic stats: issues 2, security tab 1, clones 40', expectSkipOrAnalytics: true, expectNotSkills: ['senior-security-engineer', 'application-security-bible'], label: 'analytics-stats' },
  { prompt: 'compare our README against another open source repo /browser', expectNotSkills: ['senior-frontend-engineer', 'ui-ux-laws'], label: 'meta-research-slash' },
  { prompt: 'plan how to reduce token cost and hook latency /plan /goal', expectNotSkills: ['senior-frontend-engineer', 'ui-ux-laws'], label: 'meta-plan' },
  // Should route accurately to exact task domains
  { prompt: 'fix typo in README.md', expectTier: 'SIMPLE', expectSkills: ['ponytail-lean-engineering'], label: 'simple' },
  { prompt: 'rename button padding in header CSS', expectTier: 'SIMPLE', expectSkills: ['ponytail-lean-engineering'], label: 'simple' },
  { prompt: 'fix SQL injection and JWT BOLA check in auth route', expectSkills: ['senior-security-engineer', 'senior-database-engineer'], label: 'security+db' },
  { prompt: 'add stripe webhook idempotency check in checkout API', expectSkills: ['senior-backend-engineer'], label: 'backend' },
  { prompt: 'optimize slow postgres query on orders table', expectSkills: ['senior-database-engineer'], label: 'db+perf' },
  { prompt: 'fix React modal accessibility keyboard focus and mobile 375px layout', expectSkills: ['senior-frontend-engineer'], label: 'frontend' },
  { prompt: 'configure GitHub Actions CI pipeline and Dockerfile hardening', expectSkills: ['senior-devops-sre'], label: 'devops' },
  { prompt: 'write Playwright E2E integration tests for login flow', expectSkills: ['senior-qa-engineer'], label: 'qa' },
  { prompt: 'build RAG pipeline with prompt injection defense and evals', expectSkills: ['senior-ai-ml-engineer'], label: 'ai' },
  { prompt: 'fix offline sync retry queue in React Native iOS app', expectSkills: ['senior-mobile-engineer'], label: 'mobile' },
  { prompt: 'build idempotent dbt ETL backfill pipeline with DLQ', expectSkills: ['senior-data-engineer'], label: 'data' },
  { prompt: 'production 502 outage rollback hotfix right now', expectTier: 'INCIDENT', label: 'incident' },
  { prompt: 'run brownfield audit across the repo and find all bugs', expectTier: 'BROWNFIELD_AUDIT', label: 'audit' },
  { prompt: 'build a new SaaS invoicing MVP from scratch', expectTier: 'COMPANY', expectSkills: ['ceo-product-visionary'], label: 'company' },
  { prompt: 'build full-stack React dashboard with Express API and Postgres migrations', expectTier: 'FULL_STACK', expectSkills: ['senior-frontend-engineer', 'senior-backend-engineer'], label: 'full-stack' },
  { prompt: 'refactor legacy helper without breaking callers', expectSkills: ['principal-staff-engineer'], label: 'refactor' },
];

function timeHook(scriptRel, args, payload, rootDir = ROOT) {
  const t0 = performance.now();
  const out = execFileSync(process.execPath, [path.join(rootDir, scriptRel), ...args], {
    cwd: rootDir,
    input: JSON.stringify(payload),
    encoding: 'utf8',
  });
  return {
    ms: Math.round((performance.now() - t0) * 10) / 10,
    bytes: Buffer.byteLength(out),
    approxTokens: Math.round(out.length / 4),
    out,
  };
}

function measureCorpus(rootDir) {
  const idx = JSON.parse(fs.readFileSync(path.join(rootDir, 'skills-index.json'), 'utf8'));
  let descChars = 0;
  let bodyTokens = 0;
  const sizes = [];
  for (const s of idx.skills) {
    descChars += (s.description || '').length;
    bodyTokens += s.approxTokens;
    sizes.push({ name: s.name, tokens: s.approxTokens, descLen: (s.description || '').length });
  }
  sizes.sort((a, b) => b.tokens - a.tokens);
  const top12Tokens = sizes.slice(0, 12).reduce((a, b) => a + b.tokens, 0);
  const over180Desc = sizes.filter((s) => s.descLen > 180).length;
  const rulesBytes = fs.statSync(path.join(rootDir, 'rules', 'AGENTS.md')).size;
  return {
    totalSkills: idx.totalSkills,
    descChars,
    descApproxTokens: Math.round(descChars / 4),
    over180Desc,
    bodyApproxTokens: bodyTokens,
    top12Tokens,
    rulesAgentsBytes: rulesBytes,
  };
}

function measureHooks(rootDir) {
  const sid = `bench-${Date.now()}`;
  const ss = timeHook('hooks/agy-hook.js', ['SessionStart'], { cwd: rootDir, conversationId: sid }, rootDir);
  const pre1 = timeHook('hooks/agy-hook.js', ['PreInvocation'], { cwd: rootDir, conversationId: sid, invocationNum: 1, lastUserInput: 'build full stack react express postgres auth checkout' }, rootDir);
  const preEdit = timeHook('hooks/agy-hook.js', ['PreToolUse'], { cwd: rootDir, conversationId: sid, toolCall: { name: 'edit_file', args: { Path: path.join(rootDir, 'README.md'), Target: 'a', Replacement: 'b' } } }, rootDir);
  const preSub = timeHook('hooks/agy-hook.js', ['PreToolUse'], { cwd: rootDir, conversationId: sid, toolCall: { name: 'invoke_subagent', args: { Role: 'Backend Engineer', Prompt: 'Review API' } } }, rootDir);
  const postRead = timeHook('hooks/agy-hook.js', ['PostToolUse'], { cwd: rootDir, conversationId: sid, toolCall: { name: 'read_file', args: { Path: path.join(rootDir, 'README.md') } } }, rootDir);
  const stopClean = timeHook('hooks/agy-hook.js', ['Stop'], { cwd: rootDir, conversationId: sid, terminationReason: 'NO_TOOL_CALL' }, rootDir);

  // 30-turn simulation
  const simSid = `sim30-${Date.now()}`;
  const prompts = [
    'build SaaS invoicing app with postgres and react',
    'explain jwt conceptually',
    'add auth middleware',
    'fix typo in README',
    'continue',
    'add stripe webhook',
    'check tests',
    'continue',
    'audit security',
    'continue',
  ];
  let cumBytes = 0;
  let injections = 1;
  let reanchors = 0;
  let totalMs = 0;
  const simSS = timeHook('hooks/agy-hook.js', ['SessionStart'], { cwd: rootDir, conversationId: simSid }, rootDir);
  cumBytes += simSS.bytes;
  totalMs += simSS.ms;
  for (let i = 1; i <= 30; i++) {
    const r = timeHook('hooks/agy-hook.js', ['PreInvocation'], { cwd: rootDir, conversationId: simSid, invocationNum: i, lastUserInput: prompts[(i - 1) % prompts.length] }, rootDir);
    totalMs += r.ms;
    if (r.out.includes('ANTI-DRIFT RE-ANCHOR')) reanchors++;
    if (r.bytes > 5) {
      cumBytes += r.bytes;
      injections++;
    }
  }

  return {
    sessionStartMs: ss.ms,
    sessionStartTokens: ss.approxTokens,
    preInvocationTurn1Ms: pre1.ms,
    preInvocationTurn1Tokens: pre1.approxTokens,
    preToolUseEditMs: preEdit.ms,
    preToolUseSubMs: preSub.ms,
    preToolUseSubTokens: preSub.approxTokens,
    postToolUseReadMs: postRead.ms,
    stopCleanMs: stopClean.ms,
    sim30Injections: injections,
    sim30Reanchors: reanchors,
    sim30Tokens: Math.round(cumBytes / 4),
    sim30TotalMs: Math.round(totalMs),
  };
}

function measureTools(rootDir) {
  const t1 = performance.now();
  const rmCold = execFileSync(process.execPath, [path.join(rootDir, 'scripts/repo-map.js'), rootDir], {
    encoding: 'utf8',
    env: { ...process.env, SENIOR_MAP_NO_CACHE: '1' },
  });
  const repoMapColdMs = Math.round((performance.now() - t1) * 10) / 10;

  const t2 = performance.now();
  execFileSync(process.execPath, [path.join(rootDir, 'scripts/repo-map.js'), rootDir], { encoding: 'utf8' });
  const repoMapWarmMs = Math.round((performance.now() - t2) * 10) / 10;

  const t3 = performance.now();
  execFileSync(process.execPath, [path.join(rootDir, 'scripts/repo-audit-scanner.js'), rootDir], { encoding: 'utf8' });
  const scannerMs = Math.round((performance.now() - t3) * 10) / 10;

  // fast-find.js check (optional until Slice 5)
  let fastFind = null;
  const ffPath = path.join(rootDir, 'scripts/fast-find.js');
  if (fs.existsSync(ffPath)) {
    const queries = [
      { q: 'classifyAndRoute', expectFile: 'scripts/skill-router.js' },
      { q: 'evaluateStopGate', expectFile: 'hooks/ledger.js' },
      { q: 'scanText', expectFile: 'scripts/repo-audit-scanner.js' },
      { q: 'buildRepoMap', expectFile: 'scripts/repo-map.js' },
      { q: 'installGitPreCommitHook', expectFile: 'scripts/platform-installer.js' },
    ];
    let hits = 0;
    let totalMs = 0;
    let maxTokens = 0;
    for (const item of queries) {
      const tf = performance.now();
      const out = execFileSync(process.execPath, [ffPath, item.q, rootDir], { encoding: 'utf8' });
      totalMs += performance.now() - tf;
      maxTokens = Math.max(maxTokens, Math.round(out.length / 4));
      if (out.includes(item.expectFile)) hits++;
    }
    fastFind = {
      recallTop5Pct: Math.round((hits / queries.length) * 100),
      avgMs: Math.round((totalMs / queries.length) * 10) / 10,
      maxTokens,
    };
  }

  // log-prune.js check (optional until Slice 5)
  let logPrune = null;
  const lpPath = path.join(rootDir, 'scripts/log-prune.js');
  if (fs.existsSync(lpPath)) {
    const fakeLog = [
      ...Array.from({ length: 140 }, (_, i) => `INFO [worker] processed job #${i} ok in 12ms`),
      ...Array.from({ length: 80 }, () => 'ERROR TypeError: Cannot read properties of undefined (reading "userId") at checkout.js:42'),
      ...Array.from({ length: 70 }, (_, i) => `DEBUG sql trace row=${i} SELECT id FROM items`),
      'FAIL tests/checkout.test.js: Expected status 200 received 500',
      'AssertionError: expected 1 to equal 2',
      '    at Object.<anonymous> (tests/checkout.test.js:18:10)',
    ].join('\n');
    const tp = performance.now();
    const pruned = execFileSync(process.execPath, [lpPath], { input: fakeLog, encoding: 'utf8' });
    const ms = Math.round((performance.now() - tp) * 10) / 10;
    const pct = Math.round((1 - pruned.length / fakeLog.length) * 1000) / 10;
    logPrune = {
      inputChars: fakeLog.length,
      outputChars: pruned.length,
      compressionPct: pct,
      keptFailure: pruned.includes('AssertionError') && pruned.includes('TypeError'),
      ms,
    };
  }

  return {
    repoMapColdMs,
    repoMapWarmMs,
    repoMapChars: rmCold.length,
    scannerMs,
    fastFind,
    logPrune,
  };
}

function measureRouter(rootDir) {
  delete require.cache[require.resolve(path.join(rootDir, 'scripts/skill-router.js'))];
  const { classifyAndRoute } = require(path.join(rootDir, 'scripts/skill-router.js'));
  let passed = 0;
  let falsePositives = 0;
  const failures = [];
  let tokenSum = 0;
  let routedCount = 0;

  for (const probe of ROUTER_PROBES) {
    const res = classifyAndRoute(probe.prompt, { rootDir });
    if (!res.skip) {
      tokenSum += Math.round(res.compactDirective.length / 4);
      routedCount++;
    }

    let ok = true;
    const reasons = [];
    if (probe.expectSkip && !res.skip) {
      ok = false;
      reasons.push(`expected skip, got ${res.tier}`);
      falsePositives++;
    }
    if (probe.expectSkipOrAnalytics && !res.skip && res.tier !== 'ANALYTICS') {
      ok = false;
      reasons.push(`expected skip/ANALYTICS, got ${res.tier}`);
      falsePositives++;
    }
    if (probe.expectConceptualOrSkip && !res.skip && res.tier !== 'CONCEPTUAL_QA' && res.tier !== 'META_RESEARCH') {
      ok = false;
      reasons.push(`expected conceptual/skip, got ${res.tier}`);
      falsePositives++;
    }
    if (probe.expectNotSkills) {
      const bad = probe.expectNotSkills.filter((s) => res.skills.includes(s));
      if (bad.length > 0) {
        ok = false;
        reasons.push(`unexpected skills: ${bad.join(',')}`);
        if (!reasons.some((r) => r.includes('expected'))) falsePositives++;
      }
    }
    if (probe.expectTier && res.tier !== probe.expectTier) {
      ok = false;
      reasons.push(`expected tier ${probe.expectTier}, got ${res.tier}`);
    }
    if (probe.expectSkills) {
      const missing = probe.expectSkills.filter((s) => !res.skills.includes(s));
      if (missing.length > 0) {
        ok = false;
        reasons.push(`missing skills: ${missing.join(',')}`);
      }
    }

    if (ok) passed++;
    else failures.push({ label: probe.label, prompt: probe.prompt, tier: res.tier, skills: res.skills, reasons });
  }

  return {
    totalProbes: ROUTER_PROBES.length,
    passed,
    accuracyPct: Math.round((passed / ROUTER_PROBES.length) * 1000) / 10,
    falsePositives,
    avgRoutedTokens: routedCount ? Math.round(tokenSum / routedCount) : 0,
    failures,
  };
}

function runBench(rootDir = ROOT) {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  return {
    version: pkg.version,
    measuredAt: new Date().toISOString(),
    corpus: measureCorpus(rootDir),
    hooks: measureHooks(rootDir),
    tools: measureTools(rootDir),
    router: measureRouter(rootDir),
  };
}

function formatSummary(r) {
  const lines = [
    `=== senior-engineering-os v${r.version} Benchmark ===`,
    `Corpus: ${r.corpus.totalSkills} skills | desc=${r.corpus.descApproxTokens} tok (${r.corpus.over180Desc} >180c) | body=${r.corpus.bodyApproxTokens} tok (top12=${r.corpus.top12Tokens}) | rules/AGENTS.md=${r.corpus.rulesAgentsBytes}B`,
    `Hooks: SessionStart=${r.hooks.sessionStartMs}ms/${r.hooks.sessionStartTokens}tok | PreInv1=${r.hooks.preInvocationTurn1Ms}ms/${r.hooks.preInvocationTurn1Tokens}tok | PreEdit=${r.hooks.preToolUseEditMs}ms | PreSub=${r.hooks.preToolUseSubMs}ms/${r.hooks.preToolUseSubTokens}tok`,
    `30-Turn Sim: ${r.hooks.sim30Injections} injections | ${r.hooks.sim30Reanchors} re-anchors | ${r.hooks.sim30Tokens} persistent tok | ${r.hooks.sim30TotalMs}ms total`,
    `Tools: repo-map=${r.tools.repoMapColdMs}ms cold / ${r.tools.repoMapWarmMs}ms warm (${r.tools.repoMapChars}c) | scanner=${r.tools.scannerMs}ms`,
  ];
  if (r.tools.fastFind) {
    lines.push(`fast-find: recall@5=${r.tools.fastFind.recallTop5Pct}% | avg=${r.tools.fastFind.avgMs}ms | max=${r.tools.fastFind.maxTokens} tok`);
  }
  if (r.tools.logPrune) {
    lines.push(`log-prune: ${r.tools.logPrune.compressionPct}% compressed (${r.tools.logPrune.inputChars}c -> ${r.tools.logPrune.outputChars}c) | keptFailure=${r.tools.logPrune.keptFailure} | ${r.tools.logPrune.ms}ms`);
  }
  lines.push(`Router (24 probes): ${r.router.passed}/${r.router.totalProbes} (${r.router.accuracyPct}%) | FP=${r.router.falsePositives} | avg=${r.router.avgRoutedTokens} tok`);
  if (r.router.failures.length > 0) {
    lines.push(`Router misses (${r.router.failures.length}):`);
    for (const f of r.router.failures.slice(0, 8)) {
      lines.push(`  - [${f.label}] ${f.reasons.join('; ')} | prompt="${f.prompt.slice(0, 50)}"`);
    }
  }
  return lines.join('\n');
}

module.exports = { runBench, formatSummary, ROUTER_PROBES };

if (require.main === module) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const outIdx = args.indexOf('--out');
  const result = runBench(ROOT);
  if (outIdx !== -1 && args[outIdx + 1]) {
    const outPath = path.resolve(args[outIdx + 1]);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
  }
  process.stdout.write((asJson ? JSON.stringify(result, null, 2) : formatSummary(result)) + '\n');
}
