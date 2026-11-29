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
  console.log(`senior-skills v3.1.0 (senior-engineering-os) — Universal Senior Engineering OS CLI

Usage:
  senior-skills init [targetDir] [--force]
      Scaffold the 9 persistent memory files (AGENTS.md..LESSONS_LEARNED.md)
      plus scripts/repo-map.js, repo-audit-scanner.js, and memory-sync.js.

  senior-skills install --platform <name> [--target <dir>] [--force]
      Platforms: gemini-hydrogen | gemini-cli | antigravity | antigravity-global |
                 claude | codex | cursor | windsurf | copilot | aider | chatgpt | all

  senior-skills bundle [<bundleName>] [--compact] [--full] [--skills a,b] [--budget <chars>] [--out <file>]
      Export a ready-to-paste prompt bundle.

  senior-skills list [category]
      List available skills (core, roles, domains, workflows, quality, meta, bundles, rules).

  senior-skills map [targetDir]        Fast zero-LLM codebase symbol, route & table map.
  senior-skills scan [targetDir]       Zero-LLM structural & security mistake pre-scanner.
  senior-skills sync [targetDir]       Check/record git HEAD vs STATE.md freshness (--write).
  senior-skills eval                   Run the A/B fixture evaluation checks.
  senior-skills doctor [targetDir]     Check memory files, scripts, hooks, graphify & platforms.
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

function cmdDoctor(targetDir) {
  const dir = path.resolve(targetDir || process.cwd());
  console.log(`Senior Engineering Skills Doctor (${dir})`);
  console.log(`  Node.js: ${process.version}`);

  const present = MEMORY_FILES.filter((f) => fs.existsSync(path.join(dir, f)));
  const missing = MEMORY_FILES.filter((f) => !fs.existsSync(path.join(dir, f)));
  console.log(`  Memory files present (${present.length}/${MEMORY_FILES.length}): ${present.join(', ') || 'none'}`);
  if (missing.length) console.log(`  Memory files missing: ${missing.join(', ')}`);

  for (const s of ['repo-map.js', 'repo-audit-scanner.js', 'memory-sync.js']) {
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
  console.log(`  Platform configs detected: ${activeConfigs.join(', ') || 'none (run install --platform ...)'}`);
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
    case 'scan':
      runScript('scripts/repo-audit-scanner.js', [positionals[1] || process.cwd()]);
      break;
    case 'sync':
      runScript('scripts/memory-sync.js', [positionals[1] || process.cwd(), ...(flags.write ? ['--write'] : [])]);
      break;
    case 'eval':
      runScript('evals/grade.mjs', positionals.slice(1));
      break;
    case 'doctor':
      cmdDoctor(positionals[1]);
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
