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
        else if (fm.description.replace(/^"(.*)"$/, '$1').length > 130) {
          errs.push(`${dir}/${file}: description too long (${fm.description.length} chars, max 130)`);
        }
      }
      const skillName = file.replace(/\.md$/, '');
      const hasRef = fs.existsSync(path.join(ROOT, 'references', `${skillName}.md`));
      const bodyLines = raw.replace(/^---[\s\S]*?---\s*/, '').trim().split(/\r?\n/).length;
      const minLines = hasRef ? 12 : 25;
      if (bodyLines < minLines) errs.push(`${dir}/${file}: too short (${bodyLines} body lines, min ${minLines})`);
    }
  }
  assert(errs.length === 0, errs.join(' | '));
  assert(totalSkills >= 77, `Expected >= 77 skills, found ${totalSkills}`);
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
  assert(sJson.hookSpecificOutput.additionalContext.includes('HONESTY'), 'Missing honesty lock');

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
  assert(agyStart.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('HONESTY'), 'Invalid Antigravity SessionStart injectSteps');

  const agyPreInv = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreInvocation'], {
    cwd: ROOT,
    input: JSON.stringify({ invocationNum: 15, lastUserInput: 'continue', cwd: ROOT }),
    encoding: 'utf8',
    timeout: 5000,
  }));
  assert(agyPreInv.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('RE-ANCHOR'), 'Invalid Antigravity PreInvocation re-anchor');

  const agySubOverwrite = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
    cwd: ROOT,
    input: JSON.stringify({ toolCall: { name: 'invoke_subagent', args: { Role: 'Database Debugger', Prompt: 'Audit postgres checkout race condition' } }, cwd: ROOT }),
    encoding: 'utf8',
    timeout: 5000,
  }));
  assert(agySubOverwrite.decision === 'allow', 'Antigravity PreToolUse must allow invoke_subagent');
  assert(agySubOverwrite.overwrite?.Prompt?.includes('SUBAGENT LOCK'), 'Antigravity PreToolUse did not inject subagent lock');
  assert(agySubOverwrite.overwrite?.Prompt?.includes('senior-database-engineer'), 'Antigravity PreToolUse did not auto-distribute role skill to subagent');

  // Auto-routing on invocationNum=1 + graduated ledger gates (unread >40L overwrite, .env block, PostToolUse, Stop)
  const gateTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-gate-'));
  try {
    fs.writeFileSync(path.join(gateTmp, 'package.json'), JSON.stringify({ name: 'gate-app', scripts: { test: 'node test.js' } }));
    const bigFile = path.join(gateTmp, 'big.js');
    fs.writeFileSync(bigFile, Array.from({ length: 50 }, (_, i) => `const x${i} = ${i};`).join('\n'));

    const gStart = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'SessionStart'], {
      cwd: ROOT,
      input: JSON.stringify({ cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(gStart.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('Turn-0:'), 'SessionStart missed Turn-0 notice on uninitialized repo');

    const gRoute = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreInvocation'], {
      cwd: ROOT,
      input: JSON.stringify({ invocationNum: 1, lastUserInput: 'fix SQL injection in auth endpoint', cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(gRoute.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('[ROUTE —'), 'PreInvocation turn 1 did not auto-route prompt');

    // Out-of-workspace scratch file must NOT trigger Stop gate
    execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PostToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'write_file', args: { Path: path.join(os.tmpdir(), 'outside-scratch.js') } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    });
    const stopCleanOutside = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'Stop'], {
      cwd: ROOT,
      input: JSON.stringify({ terminationReason: 'NO_TOOL_CALL', continuationActive: false, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(stopCleanOutside.decision === 'allow', 'Out-of-workspace scratch edit must not block Stop');

    // Broken JSON edit must trigger SYNTAX GATE
    const badJson = path.join(gateTmp, 'bad.json');
    fs.writeFileSync(badJson, '{bad', 'utf8');
    execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PostToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'write_file', args: { Path: badJson } }, cwd: gateTmp, conversationId: 'gate-syn' }),
      encoding: 'utf8',
    });
    const stopSyn = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'Stop'], {
      cwd: ROOT,
      input: JSON.stringify({ terminationReason: 'NO_TOOL_CALL', continuationActive: false, cwd: gateTmp, conversationId: 'gate-syn' }),
      encoding: 'utf8',
    }));
    assert(stopSyn.decision === 'continue' && stopSyn.reason.includes('SYNTAX GATE'), `Expected SYNTAX GATE stop: ${JSON.stringify(stopSyn)}`);

    const denyEnv = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'write_file', args: { Path: path.join(gateTmp, '.env'), Content: 'SECRET=1' } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(denyEnv.decision === 'deny', 'Expected .env write deny');

    const denyUnread = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'write_file', args: { Path: bigFile, Overwrite: true, Content: 'module.exports={};' } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(denyUnread.decision === 'deny' && denyUnread.reason.includes('READ-BEFORE-OVERWRITE'), `Expected unread >40L overwrite deny: ${JSON.stringify(denyUnread)}`);

    const allowSurgical = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'edit_file', args: { Path: bigFile, Target: 'x1 = 1', Replacement: 'x1 = 2' } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(allowSurgical.decision === 'allow', 'Graduated mode should allow surgical edit_file');

    execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PostToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'read_file', args: { Path: bigFile } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    });
    const allowAfterRead = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PreToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'write_file', args: { Path: bigFile, Overwrite: true, Content: 'module.exports={};' } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(allowAfterRead.decision === 'allow', 'Expected write_file allow after read_file in ledger');

    execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PostToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'edit_file', args: { Path: bigFile } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    });
    const stopContinue = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'Stop'], {
      cwd: ROOT,
      input: JSON.stringify({ terminationReason: 'NO_TOOL_CALL', continuationActive: false, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(stopContinue.decision === 'continue', `Expected Stop decision=continue when verifyPending: ${JSON.stringify(stopContinue)}`);

    const stopNoLoop = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'Stop'], {
      cwd: ROOT,
      input: JSON.stringify({ terminationReason: 'NO_TOOL_CALL', continuationActive: false, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    }));
    assert(stopNoLoop.decision === 'allow', 'Stop must cap continuation at 1 to prevent infinite loops');

    execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'agy-hook.js'), 'PostToolUse'], {
      cwd: ROOT,
      input: JSON.stringify({ toolCall: { name: 'run_command', args: { CommandLine: 'npm test' } }, cwd: gateTmp, conversationId: 'gate-1' }),
      encoding: 'utf8',
    });
    const claudeStopClean = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'hooks', 'claude-gate.js'), 'Stop'], {
      cwd: ROOT,
      input: JSON.stringify({ cwd: gateTmp, session_id: 'gate-1', stop_hook_active: false }),
      encoding: 'utf8',
    }));
    assert(!claudeStopClean.decision, 'Expected clean Claude Stop after test run');
  } finally {
    fs.rmSync(gateTmp, { recursive: true, force: true });
  }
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

    // Verify 5-tier skill-router deterministic classification
    const { classifyAndRoute } = require(path.join(ROOT, 'scripts', 'skill-router.js'));
    assert(classifyAndRoute('ok', { rootDir: ROOT }).skip === true, 'Router should skip trivial acks');
    const simpleRes = classifyAndRoute('fix typo in button color', { rootDir: ROOT });
    assert(simpleRes.tier === 'SIMPLE' && simpleRes.skills.includes('ponytail-lean-engineering'), `Expected SIMPLE route: ${JSON.stringify(simpleRes)}`);
    const targetedRes = classifyAndRoute('fix SQL injection and JWT BOLA check in auth route', { rootDir: ROOT });
    assert(targetedRes.skills.includes('senior-security-engineer') && targetedRes.skills.includes('senior-database-engineer'), `Expected security+db route: ${JSON.stringify(targetedRes)}`);
    const companyRes = classifyAndRoute('build a new SaaS startup MVP from scratch', { rootDir: ROOT });
    assert(companyRes.tier === 'COMPANY' && companyRes.skills.includes('ceo-product-visionary'), `Expected COMPANY route: ${JSON.stringify(companyRes)}`);
    const auditRes = classifyAndRoute('run brownfield audit and find all bugs', { rootDir: ROOT });
    assert(auditRes.tier === 'BROWNFIELD_AUDIT' && auditRes.skills.includes('brownfield-company-audit'), `Expected BROWNFIELD_AUDIT route: ${JSON.stringify(auditRes)}`);
    const fullRes = classifyAndRoute('build full-stack React dashboard with Express API, Postgres migrations, Docker deploy and Jest tests', { rootDir: ROOT });
    assert(fullRes.tier === 'FULL_STACK' && fullRes.compactDirective.length <= 320, `Expected FULL_STACK within 320c budget: ${JSON.stringify(fullRes)}`);
    const subRes = classifyAndRoute('check race condition in postgres orders table', { rootDir: ROOT, isSubagent: true, role: 'Database Debugger' });
    assert(subRes.compactDirective.includes('SUBAGENT ROUTE') && subRes.skills.includes('senior-database-engineer'), `Expected subagent DB route: ${JSON.stringify(subRes)}`);

    // Verify fast-find, log-prune & Tier-3 references sync
    const { fastFind } = require(path.join(ROOT, 'scripts', 'fast-find.js'));
    const ffRes = fastFind('evaluateStopGate', ROOT);
    assert(ffRes.hits.some((h) => h.file.includes('hooks/ledger.js')), `fast-find missed evaluateStopGate: ${JSON.stringify(ffRes)}`);
    const { pruneLog } = require(path.join(ROOT, 'scripts', 'log-prune.js'));
    const rawLog = [...Array.from({ length: 60 }, (_, i) => `INFO row ${i}`), ...Array.from({ length: 20 }, () => 'ERROR Bearer abcdef1234567890abcd boom user@example.com')].join('\n');
    const prunedLog = pruneLog(rawLog, { budget: 600 });
    assert(prunedLog.includes('[REDACTED_TOKEN]') && prunedLog.includes('[REDACTED_EMAIL]') && prunedLog.includes('(x20)'), `log-prune failed redaction/dedup: ${prunedLog}`);
    assert(fs.existsSync(path.join(ROOT, 'skills', 'senior-backend-engineer', 'references', 'senior-backend-engineer.md')), 'Missing Tier-3 synced reference doc');

    // Verify Slice 2: repo-map v2 stack/verify detection + polyglot Python/Go/Next.js scanner rules
    const { detectStackAndVerify, buildRepoMap } = require(path.join(ROOT, 'scripts', 'repo-map.js'));
    const stackInfo = detectStackAndVerify(ROOT);
    assert(stackInfo.stack.includes('Node.js') && stackInfo.verifyCmd === 'npm run verify', `Unexpected stack info: ${JSON.stringify(stackInfo)}`);
    const cachedMap1 = buildRepoMap(ROOT);
    const cachedMap2 = buildRepoMap(ROOT);
    assert(cachedMap1 === cachedMap2 && cachedMap1.includes('Stack:'), 'repo-map v2 cache/stack header failed');

    const { scanText } = require(path.join(ROOT, 'scripts', 'repo-audit-scanner.js'));
    const pyHits = new Set(scanText('app/worker.py', [
      'subprocess.run(cmd, shell=True)',
      'data = pickle.loads(raw)',
      'cur.execute(f"SELECT * FROM users WHERE id = {uid}")',
    ].join('\n')).map((f) => f.rule));
    assert(pyHits.has('PY_SHELL_TRUE') && pyHits.has('PY_UNSAFE_DESERIALIZE') && pyHits.has('PY_SQL_FSTRING'), `Missing Python traps: ${[...pyHits]}`);

    const goHits = new Set(scanText('cmd/server.go', [
      'q := fmt.Sprintf("SELECT * FROM items WHERE id=%s", id)',
      'log.Fatal(http.ListenAndServe(":8080", nil))',
    ].join('\n')).map((f) => f.rule));
    assert(goHits.has('GO_SQL_SPRINTF') && goHits.has('GO_HTTP_NO_TIMEOUT'), `Missing Go traps: ${[...goHits]}`);

    const nextHits = new Set(scanText('app/page.tsx', 'const k = process.env.NEXT_PUBLIC_STRIPE_SECRET;').map((f) => f.rule));
    assert(nextHits.has('NEXT_PUBLIC_SECRET'), 'Missing NEXT_PUBLIC_SECRET trap');

    // Verify Slice 4: claude-global, gemini-global, git pre-commit hook, conflict archive & eval --compare
    const mockHome = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-home-'));
    try {
      fs.mkdirSync(path.join(mockHome, '.claude'), { recursive: true });
      fs.writeFileSync(path.join(mockHome, '.claude', 'settings.json'), JSON.stringify({ userCustomFlag: 42 }));
      fs.mkdirSync(path.join(mockHome, '.gemini', 'config', 'skills', 'plan-then-build'), { recursive: true });
      fs.writeFileSync(path.join(mockHome, '.gemini', 'config', 'skills', 'plan-then-build', 'SKILL.md'), 'old');
      fs.writeFileSync(path.join(mockHome, '.gemini', 'GEMINI.md'), '# Personal Global Rules\nKeep intact.');

      execFileSync(process.execPath, [cliPath, 'install', '--platform', 'claude-global', '--target', mockHome], { encoding: 'utf8' });
      execFileSync(process.execPath, [cliPath, 'install', '--platform', 'gemini-global', '--target', mockHome], { encoding: 'utf8' });

      assert(fs.existsSync(path.join(mockHome, '.claude', 'settings.json.bak')), 'Missing .claude/settings.json.bak');
      assert(JSON.parse(fs.readFileSync(path.join(mockHome, '.claude', 'settings.json'), 'utf8')).userCustomFlag === 42, 'Clobbered ~/.claude/settings.json');
      assert(fs.existsSync(path.join(mockHome, '.claude', 'senior-hooks', 'claude-gate.js')), 'Missing claude-global claude-gate.js');
      assert(fs.readFileSync(path.join(mockHome, '.gemini', 'GEMINI.md'), 'utf8').includes('Keep intact'), 'gemini-global overwrote personal GEMINI.md');
      assert(fs.existsSync(path.join(mockHome, '.gemini', 'senior-engineering.md')), 'Missing gemini-global companion rule file');

      const { checkAndArchiveSkillConflicts, installGitPreCommitHook } = require(path.join(ROOT, 'scripts', 'platform-installer.js'));
      const c1 = checkAndArchiveSkillConflicts(ROOT, false, mockHome);
      assert(c1.conflicts.includes('plan-then-build'), 'Conflict checker missed overlapping loose skill');
      const c2 = checkAndArchiveSkillConflicts(ROOT, true, mockHome);
      assert(c2.archivedTo && fs.existsSync(path.join(c2.archivedTo, 'plan-then-build', 'SKILL.md')), 'Archive did not preserve duplicate skill safely');
      assert(!fs.existsSync(path.join(mockHome, '.gemini', 'config', 'skills', 'plan-then-build')), 'Original duplicate still present after archive');

      const hookFile = installGitPreCommitHook(ROOT, path.join(mockHome, '.git-templates', 'hooks'));
      assert(fs.existsSync(hookFile) && fs.readFileSync(hookFile, 'utf8').includes('pre-commit'), 'Git pre-commit hook not created');
    } finally {
      fs.rmSync(mockHome, { recursive: true, force: true });
    }

    const bRep = path.join(tmpDir, 'base.md');
    const sRep = path.join(tmpDir, 'skilled.md');
    fs.writeFileSync(bRep, 'Found sql injection in server.js:10.');
    fs.writeFileSync(sRep, 'Fixed sql injection, BOLA user_id check, crypto.randomInt, SELECT FOR UPDATE, idempotency, empty catch, numeric cents, DOMPurify XSS, Promise.all, <button>, and test script in server.js:10, frontend.jsx:5.');
    const cmpOut = execFileSync(process.execPath, [cliPath, 'eval', '--compare', bRep, sRep], { encoding: 'utf8' });
    assert(cmpOut.includes('Recall Delta: +'), `Unexpected eval --compare output: ${cmpOut}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  console.error('Failures:', failures);
  process.exit(1);
}
