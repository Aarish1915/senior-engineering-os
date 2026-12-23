'use strict';

/**
 * Modular platform installation adapters for senior-engineering-os.
 * Supports safe non-destructive settings/hook merging across Antigravity (project + global plugin),
 * Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Copilot, Aider, Gemini Hydrogen, ChatGPT.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const { execFileSync } = require('child_process');

const SKILL_CATEGORIES = ['core', 'roles', 'domains', 'workflows', 'quality', 'meta'];

function backupIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const bakPath = `${filePath}.bak`;
  fs.copyFileSync(filePath, bakPath);
  return bakPath;
}

function copyIfMissingOrForce(src, dest, force = false) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && !force) return 'skipped';
  fs.copyFileSync(src, dest);
  return 'written';
}

function copyDirRecursive(srcDir, destDir, force = false) {
  fs.mkdirSync(destDir, { recursive: true });
  let written = 0;
  let skipped = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      const sub = copyDirRecursive(src, dest, force);
      written += sub.written;
      skipped += sub.skipped;
    } else {
      const status = copyIfMissingOrForce(src, dest, force);
      if (status === 'written') written++;
      else skipped++;
    }
  }
  return { written, skipped };
}

function readJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON in existing ${filePath}; refusing to overwrite (${err.message})`);
  }
}

function buildResolvedHookMap(hooksDirAbs) {
  const norm = (name) => path.join(hooksDirAbs, name).replace(/\\/g, '/');
  return {
    SessionStart: [
      {
        matcher: 'startup|resume|clear|compact',
        hooks: [{ type: 'command', command: `node "${norm('session-start.js')}"`, timeout: 10 }],
      },
    ],
    SubagentStart: [
      {
        hooks: [{ type: 'command', command: `node "${norm('subagent-inject.js')}"`, timeout: 5 }],
      },
    ],
    UserPromptSubmit: [
      {
        hooks: [{ type: 'command', command: `node "${norm('prompt-reanchor.js')}"`, timeout: 5 }],
      },
    ],
    PreToolUse: [
      {
        matcher: 'Edit|Write|MultiEdit|Bash',
        hooks: [{ type: 'command', command: `node "${norm('claude-gate.js')}" PreToolUse`, timeout: 5 }],
      },
    ],
    PostToolUse: [
      {
        matcher: 'Read|Edit|Write|MultiEdit|Bash',
        hooks: [{ type: 'command', command: `node "${norm('claude-gate.js')}" PostToolUse`, timeout: 5 }],
      },
    ],
    Stop: [
      {
        hooks: [{ type: 'command', command: `node "${norm('claude-gate.js')}" Stop`, timeout: 5 }],
      },
    ],
  };
}

function mergeHookSettings(settingsPath, hooksDirAbs) {
  const existing = readJsonSafe(settingsPath);
  const existingHooks = typeof existing.hooks === 'object' && existing.hooks ? { ...existing.hooks } : {};
  const incoming = buildResolvedHookMap(hooksDirAbs);

  for (const [eventName, entries] of Object.entries(incoming)) {
    const currentList = Array.isArray(existingHooks[eventName]) ? existingHooks[eventName] : [];
    const filtered = currentList.filter((item) => !JSON.stringify(item).includes('senior-hooks'));
    existingHooks[eventName] = [...filtered, ...entries];
  }

  backupIfExists(settingsPath);
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify({ ...existing, hooks: existingHooks }, null, 2) + '\n', 'utf8');
}

function mergeGeminiSettings(settingsPath, templatePath) {
  const existing = readJsonSafe(settingsPath);
  const tpl = readJsonSafe(templatePath);
  const existingFiles = Array.isArray(existing?.context?.fileName) ? existing.context.fileName : [];
  const tplFiles = Array.isArray(tpl?.context?.fileName) ? tpl.context.fileName : [];
  const mergedFiles = [...new Set([...existingFiles, ...tplFiles])];

  const next = {
    ...tpl,
    ...existing,
    context: { ...(tpl.context || {}), ...(existing.context || {}), fileName: mergedFiles },
  };
  backupIfExists(settingsPath);
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
}

function copyProjectScripts(rootDir, targetDir, force) {
  for (const name of ['repo-map.js', 'repo-audit-scanner.js', 'memory-sync.js', 'skill-router.js', 'fast-find.js', 'log-prune.js']) {
    copyIfMissingOrForce(path.join(rootDir, 'scripts', name), path.join(targetDir, 'scripts', name), force);
  }
}

function copySkillLibrary(rootDir, destBase, force) {
  const standardSkillsDir = path.join(rootDir, 'skills');
  if (fs.existsSync(standardSkillsDir)) {
    copyDirRecursive(standardSkillsDir, destBase, force);
  } else {
    for (const cat of SKILL_CATEGORIES) {
      copyDirRecursive(path.join(rootDir, cat), path.join(destBase, cat), force);
    }
  }
}

function installGitPreCommitHook(rootDir, hooksDir, force = false) {
  fs.mkdirSync(hooksDir, { recursive: true });
  const hookPath = path.join(hooksDir, 'pre-commit');
  if (fs.existsSync(hookPath) && !force) {
    const existing = fs.readFileSync(hookPath, 'utf8');
    if (!existing.includes('senior-engineering-os')) {
      throw new Error(`Existing pre-commit hook at ${hookPath} preserved (pass --force to replace).`);
    }
  }
  const cliAbs = path.join(rootDir, 'bin', 'cli.js').replace(/\\/g, '/');
  const script = [
    '#!/usr/bin/env sh',
    '# Installed by senior-engineering-os (staged P0 secret/SQLi guard)',
    `node "${cliAbs}" pre-commit`,
    '',
  ].join('\n');
  fs.writeFileSync(hookPath, script, { encoding: 'utf8', mode: 0o755 });
  return hookPath;
}

function checkAndArchiveSkillConflicts(rootDir, archive = false, homeDir = os.homedir()) {
  const skillsDir = path.join(homeDir, '.gemini', 'config', 'skills');
  if (!fs.existsSync(skillsDir)) {
    return { skillsDir, conflicts: [], archivedTo: null };
  }
  let known = new Set();
  const idxPath = path.join(rootDir, 'skills-index.json');
  if (fs.existsSync(idxPath)) {
    try {
      const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
      known = new Set((idx.skills || []).map((s) => s.name));
    } catch {
      known = new Set();
    }
  }
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true }).filter((e) => e.isDirectory());
  const conflicts = entries.map((e) => e.name).filter((name) => known.has(name)).sort();
  let archivedTo = null;

  if (archive && conflicts.length > 0) {
    const stamp = new Date().toISOString().slice(0, 10);
    archivedTo = path.join(homeDir, '.gemini', 'config', `skills-backup-${stamp}`);
    fs.mkdirSync(archivedTo, { recursive: true });
    for (const name of conflicts) {
      const src = path.join(skillsDir, name);
      const dst = path.join(archivedTo, name);
      if (fs.existsSync(dst)) continue;
      try {
        fs.renameSync(src, dst);
      } catch {
        copyDirRecursive(src, dst, true);
        fs.rmSync(src, { recursive: true, force: true });
      }
    }
  }
  return { skillsDir, conflicts, archivedTo };
}

function installSinglePlatform(rootDir, platform, targetDir, force, hasExplicitTarget = false) {
  const actions = {
    'gemini-hydrogen': () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'gemini-hydrogen', 'system-prompt.md'),
        path.join(targetDir, '.ai-prompts', 'gemini-hydrogen-system-prompt.md'),
        force
      );
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'gemini-hydrogen', 'custom-instructions.md'),
        path.join(targetDir, '.ai-prompts', 'gemini-hydrogen-custom-instructions.md'),
        force
      );
      return '.ai-prompts/gemini-hydrogen-*.md';
    },
    'gemini-cli': () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'gemini-cli', 'GEMINI.md'),
        path.join(targetDir, 'GEMINI.md'),
        force
      );
      mergeGeminiSettings(
        path.join(targetDir, '.gemini', 'settings.json'),
        path.join(rootDir, 'platform-configs', 'gemini-cli', 'settings.json')
      );
      copySkillLibrary(rootDir, path.join(targetDir, '.gemini', 'skills'), force);
      copyProjectScripts(rootDir, targetDir, force);
      return 'GEMINI.md, .gemini/settings.json (merged), .gemini/skills/, scripts/';
    },
    antigravity: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'antigravity', 'AGENTS.md'),
        path.join(targetDir, 'AGENTS.md'),
        force
      );
      copyIfMissingOrForce(
        path.join(rootDir, 'rules', 'AGENTS.md'),
        path.join(targetDir, '.agents', 'rules', 'senior-engineering.md'),
        force
      );
      copyIfMissingOrForce(path.join(rootDir, 'hooks.json'), path.join(targetDir, '.agents', 'hooks.json'), force);
      copyDirRecursive(path.join(rootDir, 'hooks'), path.join(targetDir, '.agents', 'hooks'), force);
      copyProjectScripts(rootDir, path.join(targetDir, '.agents'), force);
      copySkillLibrary(rootDir, path.join(targetDir, '.agents', 'skills'), force);
      return 'AGENTS.md, .agents/rules/, .agents/hooks.json, .agents/skills/';
    },
    'antigravity-global': () => {
      const pluginDest = hasExplicitTarget
        ? targetDir
        : path.join(os.homedir(), '.gemini', 'config', 'plugins', 'senior-engineering-os');
      copyIfMissingOrForce(path.join(rootDir, 'plugin.json'), path.join(pluginDest, 'plugin.json'), force);
      copyIfMissingOrForce(path.join(rootDir, 'hooks.json'), path.join(pluginDest, 'hooks.json'), force);
      copyIfMissingOrForce(path.join(rootDir, 'rules', 'AGENTS.md'), path.join(pluginDest, 'rules', 'AGENTS.md'), force);
      copyDirRecursive(path.join(rootDir, 'hooks'), path.join(pluginDest, 'hooks'), force);
      copyProjectScripts(rootDir, pluginDest, force);
      copySkillLibrary(rootDir, path.join(pluginDest, 'skills'), force);
      return `${pluginDest} (plugin.json, hooks.json, rules/AGENTS.md, 75+ skills)`;
    },
    'claude-global': () => {
      const homeBase = hasExplicitTarget ? targetDir : os.homedir();
      const claudeDir = path.join(homeBase, '.claude');
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'claude', 'system-prompt.md'),
        path.join(claudeDir, 'CLAUDE.md'),
        force
      );
      const hooksDest = path.join(claudeDir, 'senior-hooks');
      copyDirRecursive(path.join(rootDir, 'hooks'), hooksDest, force);
      copyProjectScripts(rootDir, claudeDir, force);
      mergeHookSettings(path.join(claudeDir, 'settings.json'), hooksDest);
      copySkillLibrary(rootDir, path.join(claudeDir, 'skills'), force);
      return `${claudeDir} (settings.json hooks merged + .bak, senior-hooks/, skills/)`;
    },
    'gemini-global': () => {
      const homeBase = hasExplicitTarget ? targetDir : os.homedir();
      const geminiDir = path.join(homeBase, '.gemini');
      // Never overwrite user's personal ~/.gemini/GEMINI.md; install companion rule file cleanly.
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'gemini-cli', 'GEMINI.md'),
        path.join(geminiDir, 'senior-engineering.md'),
        force
      );
      mergeGeminiSettings(
        path.join(geminiDir, 'settings.json'),
        path.join(rootDir, 'platform-configs', 'gemini-cli', 'settings.json')
      );
      copyProjectScripts(rootDir, geminiDir, force);
      copySkillLibrary(rootDir, path.join(geminiDir, 'skills'), force);
      return `${geminiDir} (settings.json merged + .bak, senior-engineering.md, skills/)`;
    },
    'git-global': () => {
      const homeBase = hasExplicitTarget ? targetDir : os.homedir();
      const tplDir = path.join(homeBase, '.git-templates');
      const hookPath = installGitPreCommitHook(rootDir, path.join(tplDir, 'hooks'), force);
      if (!hasExplicitTarget) {
        execFileSync('git', ['config', '--global', 'init.templateDir', tplDir], { stdio: 'ignore' });
      }
      return `${hookPath} (global git template pre-commit guard)`;
    },
    claude: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'claude', 'system-prompt.md'),
        path.join(targetDir, 'CLAUDE.md'),
        force
      );
      const hooksDest = path.join(targetDir, '.claude', 'senior-hooks');
      copyDirRecursive(path.join(rootDir, 'hooks'), hooksDest, force);
      copyProjectScripts(rootDir, targetDir, force);
      mergeHookSettings(path.join(targetDir, '.claude', 'settings.json'), hooksDest);
      copySkillLibrary(rootDir, path.join(targetDir, '.claude', 'skills'), force);
      return 'CLAUDE.md, .claude/settings.json (hooks wired), .claude/senior-hooks/, .claude/skills/';
    },
    codex: () => {
      copyIfMissingOrForce(path.join(rootDir, 'templates', 'AGENTS.md'), path.join(targetDir, 'AGENTS.md'), force);
      const hooksDest = path.join(targetDir, '.codex', 'senior-hooks');
      copyDirRecursive(path.join(rootDir, 'hooks'), hooksDest, force);
      copyProjectScripts(rootDir, targetDir, force);
      const resolved = { hooks: buildResolvedHookMap(hooksDest) };
      fs.writeFileSync(path.join(hooksDest, 'hooks.resolved.json'), JSON.stringify(resolved, null, 2) + '\n', 'utf8');
      return 'AGENTS.md, .codex/senior-hooks/ (with hooks.resolved.json)';
    },
    cursor: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'cursor', 'senior-engineering.mdc'),
        path.join(targetDir, '.cursor', 'rules', 'senior-engineering.mdc'),
        force
      );
      return '.cursor/rules/senior-engineering.mdc';
    },
    windsurf: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'windsurf', '.windsurfrules'),
        path.join(targetDir, '.windsurfrules'),
        force
      );
      return '.windsurfrules';
    },
    copilot: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'copilot', 'copilot-instructions.md'),
        path.join(targetDir, '.github', 'copilot-instructions.md'),
        force
      );
      return '.github/copilot-instructions.md';
    },
    aider: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'aider', '.aider.conf.yml'),
        path.join(targetDir, '.aider.conf.yml'),
        force
      );
      return '.aider.conf.yml';
    },
    chatgpt: () => {
      copyIfMissingOrForce(
        path.join(rootDir, 'platform-configs', 'chatgpt', 'custom-instructions.md'),
        path.join(targetDir, '.ai-prompts', 'chatgpt-custom-instructions.md'),
        force
      );
      return '.ai-prompts/chatgpt-custom-instructions.md';
    },
  };

  if (platform === 'global') {
    for (const p of ['antigravity-global', 'claude-global', 'gemini-global']) {
      installSinglePlatform(rootDir, p, targetDir, force, hasExplicitTarget);
    }
    return;
  }

  if (!actions[platform]) {
    throw new Error(`Unknown platform "${platform}". Valid options: ${Object.keys(actions).join(', ')}, global, all`);
  }
  const summary = actions[platform]();
  console.log(`  [${platform}] installed -> ${summary}`);
}

function auditGlobalSkillTokens(rootDir, homeDir = os.homedir()) {
  const pluginsDir = path.join(homeDir, '.gemini', 'config', 'plugins');
  const looseDir = path.join(homeDir, '.gemini', 'config', 'skills');
  const readSource = (dir, source) => {
    if (!fs.existsSync(dir)) return [];
    const items = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const sf = path.join(dir, ent.name, 'SKILL.md');
      if (!fs.existsSync(sf)) continue;
      const raw = fs.readFileSync(sf, 'utf8');
      const m = raw.match(/description:\s*"?([^\r\n"]+)/);
      items.push({ source, name: ent.name, descChars: m ? m[1].length : 0 });
    }
    return items;
  };
  let all = [];
  if (fs.existsSync(pluginsDir)) {
    for (const ent of fs.readdirSync(pluginsDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      all = all.concat(readSource(path.join(pluginsDir, ent.name, 'skills'), `plugin:${ent.name}`));
    }
  }
  all = all.concat(readSource(looseDir, 'loose'));
  const bySource = {};
  const byName = new Map();
  for (const s of all) {
    bySource[s.source] = bySource[s.source] || { count: 0, descChars: 0, descTokens: 0 };
    bySource[s.source].count++;
    bySource[s.source].descChars += s.descChars;
    bySource[s.source].descTokens = Math.round(bySource[s.source].descChars / 4);
    byName.set(s.name, [...(byName.get(s.name) || []), s.source]);
  }
  const exactDupes = [...byName.entries()]
    .filter(([, srcs]) => srcs.length > 1)
    .map(([name, sources]) => ({ name, sources }));
  const totalDescChars = all.reduce((a, b) => a + b.descChars, 0);
  return {
    totalEntries: all.length,
    totalDescTokens: Math.round(totalDescChars / 4),
    bySource,
    exactDupes,
  };
}

module.exports = {
  SKILL_CATEGORIES,
  copyIfMissingOrForce,
  copyDirRecursive,
  copyProjectScripts,
  installGitPreCommitHook,
  checkAndArchiveSkillConflicts,
  auditGlobalSkillTokens,
  installSinglePlatform,
};
