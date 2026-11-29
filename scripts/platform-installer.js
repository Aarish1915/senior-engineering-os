'use strict';

/**
 * Modular platform installation adapters for senior-engineering-os.
 * Supports safe non-destructive settings/hook merging across Antigravity (project + global plugin),
 * Claude Code, Codex, Gemini CLI, Cursor, Windsurf, Copilot, Aider, Gemini Hydrogen, ChatGPT.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const SKILL_CATEGORIES = ['core', 'roles', 'domains', 'workflows', 'quality', 'meta'];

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
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
}

function copyProjectScripts(rootDir, targetDir, force) {
  for (const name of ['repo-map.js', 'repo-audit-scanner.js', 'memory-sync.js']) {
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
      return `${pluginDest} (plugin.json, hooks.json, rules/AGENTS.md, 75 skills)`;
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

  if (!actions[platform]) {
    throw new Error(`Unknown platform "${platform}". Valid options: ${Object.keys(actions).join(', ')}, all`);
  }
  const summary = actions[platform]();
  console.log(`  [${platform}] installed -> ${summary}`);
}

module.exports = {
  SKILL_CATEGORIES,
  copyIfMissingOrForce,
  copyDirRecursive,
  copyProjectScripts,
  installSinglePlatform,
};
