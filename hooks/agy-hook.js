#!/usr/bin/env node
'use strict';

/**
 * Antigravity native lifecycle hook entrypoint (`agy-customizations/docs/hooks.md`).
 * Events handled:
 *   - SessionStart: injects Skill Lock, diff-first repo-map, memory-sync, Turn-0 check & P0/P1 pre-scan
 *   - PreInvocation: zero-LLM 5-tier prompt-to-skill auto-routing + 5-turn anti-drift re-anchor
 *   - PreToolUse: subagent role/disprove injection + graduated secret/.env/unread-overwrite blocks
 *   - PostToolUse: updates session read/edit/verification ledger
 *   - Stop: single-shot verification prompt when code changed and runnable tests were skipped
 */

const path = require('path');
const {
  COMPACT_SKILL_LOCK,
  REPO_ROOT,
  readStdinSafe,
  readTurnState,
  writeTurnState,
  resolveScriptModule,
} = require('./hook-common');
const {
  buildStartupSummary,
  evaluatePreToolUse,
  recordPostToolUse,
  evaluateStopGate,
} = require('./ledger');

const TRIGGER_RE = /\b(audit|company|reanchor|verify|ship|migrate|security|refactor|cto|ceo|brownfield)\b/i;
const REANCHOR_INTERVAL = Number(process.env.SENIOR_REANCHOR_TURNS || 5);

function getWorkspace(data) {
  return data.cwd || (Array.isArray(data.workspacePaths) && data.workspacePaths[0]) || process.cwd();
}

function getSessionId(data) {
  return String(data.conversationId || data.session_id || '');
}

function handleSessionStart(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  writeTurnState({ turns: 0, lastAnchoredAt: Date.now(), lastRouteKey: '' }, sessionId, workspaceDir);
  const context = buildStartupSummary({
    workspaceDir,
    sessionId,
    loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
  });
  return {
    injectSteps: [{ systemMessage: { systemMessage: context } }],
  };
}

function handlePreInvocation(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const invocationNum = Number(data.invocationNum || 0);
  const lastInput = String(data.lastUserInput || '');
  const state = readTurnState(sessionId, workspaceDir);

  const chunks = [];
  const shouldAnchor = (invocationNum > 1 && invocationNum % REANCHOR_INTERVAL === 0) || TRIGGER_RE.test(lastInput);
  if (shouldAnchor) {
    chunks.push(`[ANTI-DRIFT RE-ANCHOR — Invocation ${invocationNum || '?'}]\n${COMPACT_SKILL_LOCK}`);
  }

  let nextRouteKey = state.lastRouteKey || '';
  try {
    const router = resolveScriptModule(path.join('scripts', 'skill-router.js'), workspaceDir);
    if (router && lastInput) {
      const routed = router.classifyAndRoute(lastInput, { rootDir: REPO_ROOT });
      if (!routed.skip && routed.compactDirective) {
        const key = `${routed.tier}:${routed.skills.join(',')}`;
        if (key !== state.lastRouteKey || shouldAnchor) {
          chunks.push(routed.compactDirective);
          nextRouteKey = key;
        }
      }
    }
  } catch {
    // Fail open on router errors.
  }

  if (nextRouteKey !== state.lastRouteKey || invocationNum > state.turns) {
    writeTurnState(
      { turns: invocationNum || state.turns + 1, lastAnchoredAt: state.lastAnchoredAt || Date.now(), lastRouteKey: nextRouteKey },
      sessionId,
      workspaceDir
    );
  }

  if (chunks.length === 0) return {};
  return {
    injectSteps: [{ systemMessage: { systemMessage: chunks.join('\n\n') } }],
  };
}

function handlePreToolUse(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const toolName = String(data.toolCall?.name || '');
  const args = data.toolCall?.args || {};
  return evaluatePreToolUse(
    toolName,
    args,
    workspaceDir,
    sessionId,
    (rel) => resolveScriptModule(rel, workspaceDir),
    REPO_ROOT
  );
}

function handlePostToolUse(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const toolName = String(data.toolCall?.name || '');
  const args = data.toolCall?.args || {};
  recordPostToolUse(toolName, args, data.error, workspaceDir, sessionId);
  return {};
}

function handleStop(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const reason = evaluateStopGate({
    workspaceDir,
    sessionId,
    loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
    alreadyContinuing: Boolean(data.continuationActive),
    reasonOk: !data.terminationReason || data.terminationReason === 'NO_TOOL_CALL',
  });
  if (!reason) return { decision: 'allow' };
  return { decision: 'continue', reason };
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
  else if (eventName === 'PostToolUse') out = handlePostToolUse(data);
  else if (eventName === 'Stop') out = handleStop(data);

  process.stdout.write(JSON.stringify(out));
}

main().then(() => process.exit(0));
