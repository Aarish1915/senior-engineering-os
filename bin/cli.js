#!/usr/bin/env node
'use strict';

/**
 * Universal CLI for senior-engineering-skills.
 * Zero external dependencies. Supports init, install, bundle, list, map, scan, sync, eval, doctor, verify.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const {
  SKILL_CATEGORIES,
  copyIfMissingOrForce,
  copyProjectScripts,
  installGitPreCommitHook,
  checkAndArchiveSkillConflicts,
  auditGlobalSkillTokens,
  installSinglePlatform,
} = require('../scripts/platform-installer');

const ROOT = path.resolve(__dirname, '..');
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

const COMPACT_LOCK = [
  '# Senior Engineering Skills (Compact Lock)',
  '1. EPISTEMIC HONESTY: State only VERIFIED (read/ran), BELIEVED (unverified), or UNKNOWN. Never invent APIs, paths, or passing tests; without command output, mark NOT VERIFIED.',
  '2. TURN-0 GATE: Read AGENTS.md/GOAL.md/STATE.md/CURRENT_PLAN.md/DECISIONS.md/LESSONS_LEARNED.md, verify manifest versions, run repo-map/scan, list assumptions, ask before >5 files.',
  '3. PROTECT WORKING CODE: Grep callers before editing; minimal surgical diffs reusing existing helpers/stdlib first; park unrequested features in FUTURE_PLAN.md.',
  '4. SECURITY & NO SILENT CATCH: Server validation, parameterized SQL, BOLA/IDOR ownership checks, env secrets, crypto-random tokens, structured errors, DB tx for money/inventory.',
  '5. COMPANY & SUBAGENTS: Route via CEO->CTO->EM->Specialists. Subagents obey targeted role skills + Independent Disprove Mandate. Stop after 2 failures.',
].join('\n');

function parseFlags(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function printHelp() {
  console.log(`senior-skills v5.0.0 (senior-engineering-os) — Universal Senior Engineering OS CLI

Usage:
  senior-skills init [targetDir] [--force]
      Scaffold the 9 persistent memory files (AGENTS.md..LESSONS_LEARNED.md)
      plus scripts/repo-map.js, repo-audit-scanner.js, and memory-sync.js.

  senior-skills install --platform <name> [--target <dir>] [--force]
      Platforms: global (antigravity-global + claude-global + gemini-global),
                 antigravity-global | claude-global | gemini-global | git-global |
                 antigravity | claude | codex | gemini-cli |
                 cursor | windsurf | copilot | aider | gemini-hydrogen | chatgpt | all

  senior-skills bundle [<bundleName>] [--compact] [--full] [--skills a,b] [--budget <chars>] [--out <file>]
      Export a ready-to-paste prompt bundle.

  senior-skills list [category]
      List available skills (core, roles, domains, workflows, quality, meta, bundles, rules).

  senior-skills map [targetDir]        Fast zero-LLM codebase symbol, route & table map.
  senior-skills find "<q>" [dir]       Zero-LLM symbol/caller/BM25 locator (<=300 tok).
  senior-skills prune [file] [--budget] SWE-agent ACI log/error deduplicator & redactor.
  senior-skills scan [dir] [--changed] Polyglot static P0-P2 security/hygiene scanner.
  senior-skills route "<prompt>"       Zero-LLM precision task classifier & skill selector.
  senior-skills sync [targetDir]       Check/record git HEAD vs STATE.md freshness (--write).
  senior-skills hook-install [dir]     Install staged pre-commit P0 secret/SQLi guard.
  senior-skills eval [--report|--compare] Run fixture check or grade/compare LLM reports.
  senior-skills bench [--json] [--out f] Measure tokens, latency, router F1, find & prune.
  senior-skills doctor [dir] [--tokens] [--archive-conflicts]
      Check memory, scripts, hooks, global token overhead & duplicate shadowing.
  senior-skills verify                 Run the skills repository verification suite.`);
}

function cmdInit(targetDir, flags) {
  const destRoot = path.resolve(targetDir || process.cwd());
  const force = Boolean(flags.force);
  console.log(`Scaffolding project memory in: ${destRoot}`);

  let written = 0;
  let skipped = 0;
  for (const file of MEMORY_FILES) {
    const status = copyIfMissingOrForce(path.join(ROOT, 'templates', file), path.join(destRoot, file), force);
    console.log(`  ${status === 'written' ? '+' : '='} ${file} (${status})`);
    if (status === 'written') written++;
    else skipped++;
  }

  copyProjectScripts(ROOT, destRoot, force);
  console.log('  + scripts/{repo-map.js, repo-audit-scanner.js, memory-sync.js} synced');
  console.log(`Done: ${written} created, ${skipped} preserved (pass --force to overwrite).`);
}

function cmdInstall(flags) {
  const platform = String(flags.platform || '').toLowerCase();
  if (!platform) {
    console.error('Error: --platform is required (e.g. --platform gemini-cli or --platform all)');
    process.exit(1);
  }
  const hasExplicitTarget = Boolean(flags.target);
  const targetDir = path.resolve(String(flags.target || process.cwd()));
  const force = Boolean(flags.force);

  console.log(`Installing into: ${platform === 'antigravity-global' && !hasExplicitTarget ? '~/.gemini/config/plugins/senior-engineering-os' : targetDir}`);
  if (platform === 'all') {
    for (const p of ['antigravity', 'gemini-cli', 'cursor', 'windsurf', 'copilot', 'claude', 'gemini-hydrogen']) {
      installSinglePlatform(ROOT, p, targetDir, force, hasExplicitTarget);
    }
    copyProjectScripts(ROOT, targetDir, force);
    console.log('  [scripts] installed -> scripts/{repo-map.js, repo-audit-scanner.js, memory-sync.js}');
  } else {
    installSinglePlatform(ROOT, platform, targetDir, force, hasExplicitTarget);
  }
}

function findSkillFile(skillName) {
  const clean = skillName.trim().replace(/\.md$/, '');
  for (const cat of SKILL_CATEGORIES) {
    const candidate = path.join(ROOT, cat, `${clean}.md`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function cmdBundle(name, flags) {
  const bundlesDir = path.join(ROOT, 'bundles');
  if (!name && !flags.skills) {
    console.log('Available bundles:');
    for (const f of fs.readdirSync(bundlesDir).filter((x) => x.endsWith('.md')).sort()) {
      console.log(`  - ${f.replace(/\.md$/, '')}`);
    }
    return;
  }

  let output = '';
  if (name) {
    const clean = name.replace(/\.md$/, '');
    const bundlePath = path.join(bundlesDir, `${clean}.md`);
    if (!fs.existsSync(bundlePath)) {
      console.error(`Bundle not found: ${clean}`);
      process.exit(1);
    }
    output = fs.readFileSync(bundlePath, 'utf8');
  }

  if (flags.skills) {
    const names = String(flags.skills).split(',').map((s) => s.trim()).filter(Boolean);
    const skillBlocks = [];
    for (const skillName of names) {
      const p = findSkillFile(skillName);
      if (!p) {
        console.error(`Skill not found: ${skillName}`);
        process.exit(1);
      }
      skillBlocks.push(fs.readFileSync(p, 'utf8').replace(/^---[\s\S]*?---\s*/, ''));
    }
    output = output ? `${output}\n\n---\n\n${skillBlocks.join('\n\n---\n\n')}` : skillBlocks.join('\n\n---\n\n');
  }

  if (flags.compact) {
    const compactBody = output.replace(/^>.*$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    const combined = `${COMPACT_LOCK}\n\n---\n\n${compactBody}`;
    const limit = Number(flags.budget || 2600);
    output = combined.length > limit ? combined.slice(0, limit - 24).trimEnd() + '\n...(trimmed to budget)' : combined;
  } else if (flags.full) {
    const coreFiles = ['anti-hallucination.md', 'strict-skill-gate.md', 'structured-thinking.md', 'evidence-based-reasoning.md'];
    const coreSections = coreFiles
      .map((f) => fs.readFileSync(path.join(ROOT, 'core', f), 'utf8').replace(/^---[\s\S]*?---\s*/, ''))
      .join('\n\n---\n\n');
    const nonNeg = fs.readFileSync(path.join(ROOT, 'rules', 'non-negotiables.md'), 'utf8');
    output = `${output}\n\n---\n\n${nonNeg}\n\n---\n\n${coreSections}`;
  }

  if (flags.budget && !flags.compact) {
    const limit = Number(flags.budget);
    if (output.length > limit) {
      output = output.slice(0, limit - 24).trimEnd() + '\n...(trimmed to budget)';
    }
  }

  if (flags.out) {
    const outPath = path.resolve(String(flags.out));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, output, 'utf8');
    console.log(`Wrote bundle (${output.length} chars) to ${outPath}`);
  } else {
    process.stdout.write(output);
  }
}

function cmdList(category) {
  const cats = category ? [category] : [...SKILL_CATEGORIES, 'bundles', 'rules'];
  for (const cat of cats) {
    const dir = path.join(ROOT, cat);
    if (!fs.existsSync(dir)) {
      console.error(`Unknown category: ${cat}`);
      process.exit(1);
    }
    const items = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
    console.log(`\n[${cat}] (${items.length})`);
    for (const item of items) {
      console.log(`  - ${item.replace(/\.md$/, '')}`);
    }
  }
}

function runScript(relPath, args = []) {
  const target = path.join(ROOT, relPath);
  if (!fs.existsSync(target)) {
    console.error(`Module not installed yet: ${relPath}`);
    process.exit(1);
  }
  execFileSync(process.execPath, [target, ...args], { stdio: 'inherit' });
}

function cmdDoctor(targetDir, flags = {}) {
  const dir = path.resolve(targetDir || process.cwd());
  const os = require('os');
  console.log(`Senior Engineering Skills Doctor (${dir})`);
  console.log(`  Node.js: ${process.version}`);

  const present = MEMORY_FILES.filter((f) => fs.existsSync(path.join(dir, f)));
  const missing = MEMORY_FILES.filter((f) => !fs.existsSync(path.join(dir, f)));
  console.log(`  Memory files present (${present.length}/${MEMORY_FILES.length}): ${present.join(', ') || 'none'}`);
  if (missing.length) console.log(`  Memory files missing: ${missing.join(', ')}`);

  for (const s of ['repo-map.js', 'repo-audit-scanner.js', 'memory-sync.js', 'skill-router.js', 'fast-find.js', 'log-prune.js']) {
    console.log(`  scripts/${s}: ${fs.existsSync(path.join(dir, 'scripts', s)) ? 'present' : 'missing (run init)'}`);
  }
  console.log(`  graphify-out/graph.json: ${fs.existsSync(path.join(dir, 'graphify-out', 'graph.json')) ? 'present (graph-first ready)' : 'not built'}`);

  const configs = [
    'GEMINI.md',
    'CLAUDE.md',
    '.claude/settings.json',
    '.windsurfrules',
    '.cursor/rules/senior-engineering.mdc',
    '.github/copilot-instructions.md',
    '.agents/rules/senior-engineering.md',
  ];
  const activeConfigs = configs.filter((c) => fs.existsSync(path.join(dir, c)));
  console.log(`  Project configs detected: ${activeConfigs.join(', ') || 'none'}`);

  const home = os.homedir();
  const globals = [
    ['antigravity-global', path.join(home, '.gemini', 'config', 'plugins', 'senior-engineering-os', 'plugin.json')],
    ['claude-global', path.join(home, '.claude', 'senior-hooks', 'claude-gate.js')],
    ['gemini-global', path.join(home, '.gemini', 'senior-engineering.md')],
  ].filter(([, p]) => fs.existsSync(p)).map(([n]) => n);
  console.log(`  Global installs active: ${globals.join(', ') || 'none (run install --platform global)'}`);

  const conflictRes = checkAndArchiveSkillConflicts(ROOT, Boolean(flags['archive-conflicts']));
  if (conflictRes.conflicts.length > 0) {
    if (conflictRes.archivedTo) {
      console.log(`  Archived ${conflictRes.conflicts.length} duplicate loose skills from ${conflictRes.skillsDir} -> ${conflictRes.archivedTo}`);
    } else {
      console.log(`  Duplicate skill warning (${conflictRes.conflicts.length} loose skills in ${conflictRes.skillsDir} overlap senior-engineering-os): ${conflictRes.conflicts.join(', ')}`);
      console.log('    Run `senior-skills doctor --archive-conflicts` to move duplicates safely to a backup folder.');
    }
  } else {
    console.log('  Duplicate skill conflicts: none');
  }

  if (flags.tokens) {
    const tokReport = auditGlobalSkillTokens(ROOT, home);
    console.log(`  Always-on skill metadata overhead: ${tokReport.totalEntries} skills = ~${tokReport.totalDescTokens} tokens`);
    for (const [src, info] of Object.entries(tokReport.bySource).sort((a, b) => b[1].descTokens - a[1].descTokens)) {
      console.log(`    - ${src}: ${info.count} skills (~${info.descTokens} desc tokens)`);
    }
    if (tokReport.exactDupes.length > 0) {
      console.log(`  Cross-plugin exact duplicate names (${tokReport.exactDupes.length}): ${tokReport.exactDupes.map((d) => `${d.name} [${d.sources.join(', ')}]`).join('; ')}`);
    }
  }
}

function cmdPreCommit(targetDir) {
  const dir = path.resolve(targetDir || process.cwd());
  let staged = [];
  try {
    staged = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
      cwd: dir,
      encoding: 'utf8',
    }).split(/\r?\n/).filter(Boolean);
  } catch {
    process.exit(0);
  }
  const { scanText } = require(path.join(ROOT, 'scripts', 'repo-audit-scanner.js'));
  const blockers = [];
  for (const rel of staged) {
    if (/(^|\/)\.env(?:\.[^/]+)?$/i.test(rel) && !/\.(example|sample|template)$/i.test(rel)) {
      blockers.push(`[P0] ${rel}: Refusing to commit secret .env file`);
      continue;
    }
    if (/(^|\/)scripts\/repo-audit-scanner\.js$/.test(rel) || /\.md$/i.test(rel)) continue;
    const abs = path.join(dir, rel);
    if (!fs.existsSync(abs) || !fs.lstatSync(abs).isFile()) continue;
    const hits = scanText(rel, fs.readFileSync(abs, 'utf8')).filter((f) => f.severity === 'P0');
    for (const h of hits) blockers.push(`[${h.severity}] ${h.location} (${h.rule}): ${h.detail}`);
  }
  if (blockers.length > 0) {
    console.error('senior-engineering-os pre-commit gate blocked P0 issue(s):');
    for (const b of blockers.slice(0, 10)) console.error('  ' + b);
    process.exit(1);
  }
}

function main() {
  const { positionals, flags } = parseFlags(process.argv.slice(2));
  const cmd = positionals[0];

  if (!cmd || flags.help || flags.h || cmd === 'help') {
    printHelp();
    return;
  }

  switch (cmd) {
    case 'init':
      cmdInit(positionals[1], flags);
      break;
    case 'install':
      cmdInstall(flags);
      break;
    case 'bundle':
      cmdBundle(positionals[1], flags);
      break;
    case 'list':
      cmdList(positionals[1]);
      break;
    case 'map':
      console.log(require(path.join(ROOT, 'scripts', 'repo-map.js')).buildRepoMap(positionals[1] || process.cwd()));
      break;
    case 'find':
      runScript('scripts/fast-find.js', process.argv.slice(3));
      break;
    case 'prune':
      runScript('scripts/log-prune.js', process.argv.slice(3));
      break;
    case 'scan':
      runScript('scripts/repo-audit-scanner.js', process.argv.slice(3));
      break;
    case 'route': {
      const router = require(path.join(ROOT, 'scripts', 'skill-router.js'));
      const res = router.classifyAndRoute(positionals.slice(1).join(' '), {
        rootDir: ROOT,
        isSubagent: Boolean(flags.subagent),
      });
      if (flags.json) console.log(JSON.stringify(res, null, 2));
      else console.log(res.skip ? '[TRIVIAL] No skill overhead needed.' : res.compactDirective);
      break;
    }
    case 'sync':
      runScript('scripts/memory-sync.js', [positionals[1] || process.cwd(), ...(flags.write ? ['--write'] : [])]);
      break;
    case 'hook-install': {
      const targetRepo = path.resolve(positionals[1] || process.cwd());
      const hookPath = installGitPreCommitHook(ROOT, path.join(targetRepo, '.git', 'hooks'), Boolean(flags.force));
      console.log(`Installed staged pre-commit guard -> ${hookPath}`);
      break;
    }
    case 'pre-commit':
      cmdPreCommit(positionals[1]);
      break;
    case 'eval':
      runScript('evals/grade.mjs', process.argv.slice(3));
      break;
    case 'bench':
      runScript('scripts/bench.js', process.argv.slice(3));
      break;
    case 'doctor':
      cmdDoctor(positionals[1], flags);
      break;
    case 'verify':
      runScript('scripts/verify.mjs');
      break;
    default:
      console.error(`Unknown command: ${cmd}`);
      printHelp();
      process.exit(1);
  }
}

main();
