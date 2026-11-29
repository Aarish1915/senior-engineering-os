#!/usr/bin/env node
'use strict';

/**
 * Antigravity native lifecycle hook entrypoint (`agy-customizations/docs/hooks.md`).
 * Events handled:
 *   - SessionStart: injects compact Skill Lock + repo-map + git memory-sync into `injectSteps`
 *   - PreInvocation: re-anchors Skill Lock every 5 invocations or on audit/company/verify triggers
 *   - PreToolUse (invoke_subagent): overwrites subagent Prompt with Role & Disprove Lock
 */

const fs = require('fs');
const path = require('path');
const {
  COMPACT_SKILL_LOCK,
  SUBAGENT_LOCK,
  REPO_ROOT,
  readStdinSafe,
} = require('./hook-common');

const TRIGGER_RE = /\b(audit|company|reanchor|verify|ship|migrate|security|refactor|cto|ceo|brownfield)\b/i;
const REANCHOR_INTERVAL = Number(process.env.SENIOR_REANCHOR_TURNS || 5);

function loadModuleFromCandidates(relPath, workspaceDir) {
  const candidates = [
    path.join(REPO_ROOT, relPath),
    workspaceDir ? path.join(path.resolve(workspaceDir), relPath) : null,
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return require(c);
  }
  return null;
}

function handleSessionStart(data) {
  const workspaceDir = data.cwd || (Array.isArray(data.workspacePaths) && data.workspacePaths[0]) || process.cwd();
  const parts = [COMPACT_SKILL_LOCK];

  try {
    const repoMap = loadModuleFromCandidates(path.join('scripts', 'repo-map.js'), workspaceDir);
    if (repoMap) {
      const mapOut = repoMap.buildRepoMap(workspaceDir);
      if (mapOut) parts.push(mapOut);
    }
  } catch {
    // Fail open on map errors so session startup is never blocked.
  }

  try {
    const memSync = loadModuleFromCandidates(path.join('scripts', 'memory-sync.js'), workspaceDir);
    if (memSync) {
      const syncRes = memSync.getSyncReport(workspaceDir, false);
      if (syncRes && syncRes.message) parts.push(syncRes.message);
    }
  } catch {
    // Fail open if git sync is unavailable.
  }

  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: parts.join('\n\n'),
        },
      },
    ],
  };
}

function handlePreInvocation(data) {
  const invocationNum = Number(data.invocationNum || 0);
  const lastInput = String(data.lastUserInput || '');
  const shouldAnchor = (invocationNum > 1 && invocationNum % REANCHOR_INTERVAL === 0) || TRIGGER_RE.test(lastInput);
  if (!shouldAnchor) return {};

  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: `[ANTI-DRIFT RE-ANCHOR — Invocation ${invocationNum || '?'}]\n${COMPACT_SKILL_LOCK}`,
        },
      },
    ],
  };
}

function handlePreToolUse(data) {
  const toolName = String(data.toolCall?.name || '');
  if (toolName !== 'invoke_subagent') {
    return { decision: 'allow' };
  }

  const prompt = String(data.toolCall?.args?.Prompt || '');
  if (!prompt || prompt.includes('SUBAGENT SPECIALIST LOCK')) {
    return { decision: 'allow' };
  }

  return {
    decision: 'allow',
    overwrite: {
      Prompt: `${prompt}\n\n${SUBAGENT_LOCK}`,
    },
  };
}

async function main() {
  const eventArg = process.argv[2] || '';
  const raw = await readStdinSafe(500);
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  const eventName = eventArg || String(data.hookEventName || '');
  let out = {};
  if (eventName === 'SessionStart') out = handleSessionStart(data);
  else if (eventName === 'PreInvocation') out = handlePreInvocation(data);
  else if (eventName === 'PreToolUse') out = handlePreToolUse(data);

  process.stdout.write(JSON.stringify(out));
}

main().then(() => process.exit(0));
