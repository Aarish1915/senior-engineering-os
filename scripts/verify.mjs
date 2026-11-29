#!/usr/bin/env node
/**
 * Master verification harness for senior-engineering-skills.
 * Validates all skill frontmatter, body depth, templates, rules, bundles,
 * platform configs, repo-map.js, anti-drift hooks, and CLI end-to-end.
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import assert from 'assert';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SKILL_DIRS = ['core', 'roles', 'domains', 'workflows', 'quality', 'meta'];
const REQUIRED_TEMPLATES = [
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

let passed = 0;
let failed = 0;
const failures = [];

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, message: err.message });
    console.error(`  FAIL  ${name}: ${err.message}`);
  }
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].trim();
  }
  return fields;
}

console.log('=== Senior Engineering Skills Verification ===');

// 1. Verify ALL skill files without stopping on first error
check('Skill directories, frontmatter & depth integrity', () => {
  const errs = [];
  let totalSkills = 0;
  for (const dir of SKILL_DIRS) {
    const absDir = path.join(ROOT, dir);
    if (!fs.existsSync(absDir)) {
      errs.push(`Missing directory: ${dir}`);
      continue;
    }
    const files = fs.readdirSync(absDir).filter((f) => f.endsWith('.md'));
    if (files.length === 0) errs.push(`Empty skill dir: ${dir}`);
    for (const file of files) {
      totalSkills++;
      const raw = fs.readFileSync(path.join(absDir, file), 'utf8');
      const fm = parseFrontmatter(raw);
      if (!fm) errs.push(`${dir}/${file}: missing YAML frontmatter`);
      else {
        if (!fm.name) errs.push(`${dir}/${file}: missing frontmatter name`);
        if (!fm.description) errs.push(`${dir}/${file}: missing frontmatter description`);
      }
      const bodyLines = raw.replace(/^---[\s\S]*?---\s*/, '').trim().split(/\r?\n/).length;
      if (bodyLines < 25) errs.push(`${dir}/${file}: too short (${bodyLines} body lines, min 25)`);
    }
  }
  assert(errs.length === 0, errs.join(' | '));
  assert(totalSkills >= 75, `Expected >= 75 skills, found ${totalSkills}`);
  const indexPath = path.join(ROOT, 'skills-index.json');
  assert(fs.existsSync(indexPath), 'Missing skills-index.json (run node scripts/build-adapters.js)');
  const idx = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  assert(idx.totalSkills === totalSkills, `skills-index.json mismatch: ${idx.totalSkills} vs ${totalSkills}`);

  const exportedDirs = fs.readdirSync(path.join(ROOT, 'skills'), { withFileTypes: true }).filter((d) => d.isDirectory());
  assert(exportedDirs.length === totalSkills, `skills/*/SKILL.md mismatch: ${exportedDirs.length} vs ${totalSkills}`);
  for (const d of exportedDirs) {
    assert(fs.existsSync(path.join(ROOT, 'skills', d.name, 'SKILL.md')), `Missing SKILL.md in skills/${d.name}`);
  }
  console.log(`         Verified ${totalSkills} skill files across ${SKILL_DIRS.length} layers (+ skills/*/SKILL.md & skills-index.json)`);
});

// 2. Verify all 9 memory templates exist
check('9 persistent memory templates present', () => {
  for (const tpl of REQUIRED_TEMPLATES) {
    const p = path.join(ROOT, 'templates', tpl);
    assert(fs.existsSync(p), `Missing template: templates/${tpl}`);
    assert(fs.statSync(p).size > 100, `Template too small: templates/${tpl}`);
  }
});

// 3. Verify rules, bundles, platform-configs, and docs populated
check('Rules, bundles, platform-configs, docs, and root packaging present', () => {
  for (const dir of ['rules', 'bundles', 'platform-configs', 'docs']) {
    const abs = path.join(ROOT, dir);
    assert(fs.existsSync(abs), `Missing directory: ${dir}`);
    const items = fs.readdirSync(abs, { recursive: true }).filter((x) => !String(x).startsWith('.'));
    assert(items.length > 0, `Empty directory: ${dir}`);
  }
  for (const rootFile of [
    'AGENTS.md',
    'README.md',
    'CHANGELOG.md',
    'SECURITY.md',
    'LICENSE',
    'package.json',
    'plugin.json',
    'gemini-extension.json',
    'hooks.json',
    '.gitattributes',
    '.github/workflows/verify.yml',
    '.claude-plugin/plugin.json',
    '.claude-plugin/marketplace.json',
    'install.sh',
    'install.ps1',
  ]) {
    assert(fs.existsSync(path.join(ROOT, rootFile)), `Missing root release file: ${rootFile}`);
  }
  assert(fs.statSync(path.join(ROOT, 'rules', 'AGENTS.md')).size <= 24000, 'rules/AGENTS.md exceeds Antigravity 24KB per-rule cap');
});

// 4. Verify scripts/repo-map.js executes cleanly and extracts ESM, CJS, routes & SQL tables
check('scripts/repo-map.js executes and extracts ESM/CJS/routes/SQL', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'repo-map.js'), ROOT], {
    encoding: 'utf8',
    timeout: 5000,
  });
  assert(out.includes('Codebase map'), 'Unexpected repo-map output');
  assert(out.includes('scripts/'), 'Expected scripts/ in repo-map output');

  const { extractSymbols } = require(path.join(ROOT, 'scripts', 'repo-map.js'));

  const jsSyms = extractSymbols(
    'routes/orders.js',
    [
      'module.exports = function legacyOrder() {}',
      'module.exports.namedCjs = () => {}',
      'class OrderService {}',
      "app.get('/api/orders', () => {})",
    ].join('\n')
  );
  assert(jsSyms.includes('legacyOrder'), 'Missing module.exports function');
  assert(jsSyms.includes('namedCjs'), 'Missing module.exports.namedCjs');
  assert(jsSyms.includes('OrderService'), 'Missing class OrderService');
  assert(jsSyms.includes('GET /api/orders'), 'Missing HTTP route extraction');

  const sqlSyms = extractSymbols('db/schema.sql', 'CREATE TABLE IF NOT EXISTS public.orders (id uuid);');
  assert(sqlSyms.includes('table:orders'), `Missing SQL table extraction: ${sqlSyms}`);
});

// 5. Verify anti-drift hooks emit valid JSON and isolate state per repo/session
check('Anti-drift lifecycle hooks emit valid JSON and isolate turn state', () => {
  const { getStateFile } = require(path.join(ROOT, 'hooks', 'hook-common.js'));
  assert(getStateFile('sess1', path.join(ROOT, 'core')) !== getStateFile('sess1', path.join(ROOT, 'roles')), 'Expected per-repo turn state isolation');
  assert(getStateFile('sess1', ROOT) !== getStateFile('sess2', ROOT), 'Expected per-session turn state isolation');

  const sessionOut = execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'session-start.js')], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 5000,
  });
  const sJson = JSON.parse(sessionOut);
  assert(sJson.hookSpecificOutput?.hookEventName === 'SessionStart', 'Invalid SessionStart hook JSON');
  assert(sJson.hookSpecificOutput.additionalContext.includes('EPISTEMIC HONESTY'), 'Missing honesty lock');

  const subOut = execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'subagent-inject.js')], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 5000,
  });
  const subJson = JSON.parse(subOut);
  assert(subJson.hookSpecificOutput?.hookEventName === 'SubagentStart', 'Invalid SubagentStart hook JSON');

  const promptOut = execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'prompt-reanchor.js')], {
    cwd: ROOT,
    input: JSON.stringify({ prompt: 'Run full brownfield audit', session_id: 'verify-test' }),
    encoding: 'utf8',
    timeout: 5000,
  });
  const pJson = JSON.parse(promptOut);
  assert(pJson.hookSpecificOutput?.hookEventName === 'UserPromptSubmit', 'Invalid UserPromptSubmit hook JSON');

  // Antigravity native hook checks (SessionStart, PreInvocation, PreToolUse invoke_subagent prompt overwrite)
  const agyStart = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'SessionStart'], {
    cwd: ROOT,
    input: JSON.stringify({ cwd: ROOT, workspacePaths: [ROOT] }),
    encoding: 'utf8',
    timeout: 5000,
  }));
  assert(agyStart.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('EPISTEMIC HONESTY'), 'Invalid Antigravity SessionStart injectSteps');

  const agyPreInv = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreInvocation'], {
    cwd: ROOT,
    input: JSON.stringify({ invocationNum: 10, lastUserInput: 'continue', cwd: ROOT }),
    encoding: 'utf8',
    timeout: 5000,
  }));
  assert(agyPreInv.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('ANTI-DRIFT RE-ANCHOR'), 'Invalid Antigravity PreInvocation re-anchor');

  const agySubOverwrite = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
    cwd: ROOT,
    input: JSON.stringify({ toolCall: { name: 'invoke_subagent', args: { Prompt: 'Audit backend API' } }, cwd: ROOT }),
    encoding: 'utf8',
    timeout: 5000,
  }));
  assert(agySubOverwrite.decision === 'allow', 'Antigravity PreToolUse must allow invoke_subagent');
  assert(agySubOverwrite.overwrite?.Prompt?.includes('SUBAGENT SPECIALIST LOCK'), 'Antigravity PreToolUse did not inject subagent lock');
});

// 6. Verify CLI init, install --platform all (with settings merge), bundle modes, doctor end-to-end
check('CLI init, install --platform all, hook wiring, bundle modes & doctor', () => {
  const cliPath = path.join(ROOT, 'bin', 'cli.js');
  assert(fs.existsSync(cliPath), 'Missing bin/cli.js');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'senior-skills-test-'));
  try {
    // Seed pre-existing .claude/settings.json to verify safe non-destructive merge
    fs.mkdirSync(path.join(tmpDir, '.claude'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, '.claude', 'settings.json'),
      JSON.stringify({ customSetting: true, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [] }] } }),
      'utf8'
    );

    execFileSync(process.execPath, [cliPath, 'init', tmpDir], { encoding: 'utf8', timeout: 8000 });
    for (const tpl of REQUIRED_TEMPLATES) {
      assert(fs.existsSync(path.join(tmpDir, tpl)), `CLI init did not scaffold ${tpl}`);
    }
    assert(fs.existsSync(path.join(tmpDir, 'scripts', 'repo-map.js')), 'CLI init missing scripts/repo-map.js');

    execFileSync(process.execPath, [cliPath, 'install', '--platform', 'all', '--target', tmpDir], {
      encoding: 'utf8',
      timeout: 12000,
    });
    for (const expected of [
      'GEMINI.md',
      'CLAUDE.md',
      '.claude/settings.json',
      '.windsurfrules',
      '.cursor/rules/senior-engineering.mdc',
      '.github/copilot-instructions.md',
      '.agents/rules/senior-engineering.md',
      '.agents/hooks.json',
      '.agents/hooks/agy-hook.js',
      '.agents/skills/anti-hallucination/SKILL.md',
    ]) {
      assert(fs.existsSync(path.join(tmpDir, expected)), `Platform install missing ${expected}`);
    }

    const tmpAgyPlugin = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-plugin-test-'));
    try {
      execFileSync(process.execPath, [cliPath, 'install', '--platform', 'antigravity-global', '--target', tmpAgyPlugin], {
        encoding: 'utf8',
        timeout: 10000,
      });
      for (const expected of ['plugin.json', 'hooks.json', 'rules/AGENTS.md', 'hooks/agy-hook.js', 'skills/anti-hallucination/SKILL.md']) {
        assert(fs.existsSync(path.join(tmpAgyPlugin, expected)), `antigravity-global missing ${expected}`);
      }
    } finally {
      fs.rmSync(tmpAgyPlugin, { recursive: true, force: true });
    }

    const claudeSettings = JSON.parse(fs.readFileSync(path.join(tmpDir, '.claude', 'settings.json'), 'utf8'));
    assert(claudeSettings.customSetting === true, 'Clobbered existing .claude/settings.json keys');
    assert(Array.isArray(claudeSettings.hooks?.PreToolUse), 'Clobbered existing PreToolUse hook');
    assert(Array.isArray(claudeSettings.hooks?.SessionStart), 'Did not wire SessionStart hook');
    assert(!JSON.stringify(claudeSettings).includes('${PLUGIN_ROOT}'), 'Unresolved ${PLUGIN_ROOT} in .claude/settings.json');

    const bundleOut = execFileSync(process.execPath, [cliPath, 'bundle', 'company-full-team', '--full'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert(bundleOut.includes('Anti-Hallucination'), 'Full bundle missing inlined anti-hallucination');
    assert(bundleOut.includes('Strict Skill Gate'), 'Full bundle missing inlined strict-skill-gate');

    const compactOut = execFileSync(process.execPath, [cliPath, 'bundle', 'company-full-team', '--compact'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert(compactOut.length <= 2600, `Compact bundle exceeded 2600 chars: ${compactOut.length}`);
    assert(compactOut.includes('EPISTEMIC HONESTY'), 'Compact bundle missing lock');

    const customOut = execFileSync(process.execPath, [cliPath, 'bundle', '--skills', 'senior-backend-engineer,senior-security-engineer'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert(customOut.includes('Senior Backend Engineer') && customOut.includes('Senior Application Security Engineer'), 'Custom --skills composer failed');

    const doctorOut = execFileSync(process.execPath, [cliPath, 'doctor', tmpDir], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert(doctorOut.includes('Memory files present (9/9)'), `Unexpected doctor output: ${doctorOut}`);

    // Verify repo-audit-scanner catches planted traps & reports 0 false positives on clean repo
    const { scanRepo } = require(path.join(ROOT, 'scripts', 'repo-audit-scanner.js'));
    const selfScan = scanRepo(ROOT);
    assert(selfScan.findings.length === 0, `Unexpected self-scan hits: ${JSON.stringify(selfScan.findings)}`);

    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'auth.js'),
      [
        "const token = Math.random().toString(36);",
        "const q = `SELECT * FROM users WHERE id = ${req.params.id}`;",
        "try { doWork(); } catch (e) {}",
      ].join('\n'),
      'utf8'
    );
    const dirtyScan = scanRepo(tmpDir);
    const rulesHit = new Set(dirtyScan.findings.map((f) => f.rule));
    assert(rulesHit.has('SQL_INTERPOLATION'), 'Scanner missed SQL_INTERPOLATION');
    assert(rulesHit.has('SILENT_CATCH'), 'Scanner missed SILENT_CATCH');
    assert(rulesHit.has('WEAK_RANDOM_AUTH'), 'Scanner missed WEAK_RANDOM_AUTH');

    const evalOut = execFileSync(process.execPath, [cliPath, 'eval'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    assert(evalOut.includes('Eval Fixture Self-Check: PASS'), `Eval self-check failed: ${evalOut}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  console.error('Failures:', failures);
  process.exit(1);
}
