#!/usr/bin/env node
'use strict';

/**
 * Antigravity native lifecycle hook entrypoint (`agy-customizations/docs/hooks.md`).
 * v5.0 optimizations: lazy module loading per event, 15-turn re-anchor interval
 * (systemMessage persists in Antigravity trajectory!), zero duplicate route re-emission.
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

const TRIGGER_RE = /\b(reanchor|brownfield|full\s+audit|company\s+mode)\b/i;
const REANCHOR_INTERVAL = Number(process.env.SENIOR_REANCHOR_TURNS || 15);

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
  const { buildStartupSummary } = require('./ledger');
  const context = buildStartupSummary({
    workspaceDir,
    sessionId,
    loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
  });
  return { injectSteps: [{ systemMessage: { systemMessage: context } }] };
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
    chunks.push(`[RE-ANCHOR — Inv ${invocationNum || '?'}]\n${COMPACT_SKILL_LOCK}`);
  }

  let nextRouteKey = state.lastRouteKey || '';
  if (lastInput) {
    try {
      const router = resolveScriptModule(path.join('scripts', 'skill-router.js'), workspaceDir);
      if (router) {
        const routed = router.classifyAndRoute(lastInput, { rootDir: REPO_ROOT });
        if (!routed.skip && routed.compactDirective) {
          const key = `${routed.tier}:${routed.skills.join(',')}`;
          // Never re-emit identical route directive even on re-anchor turns
          if (key !== state.lastRouteKey) {
            chunks.push(routed.compactDirective);
            nextRouteKey = key;
          }
        }
      }
    } catch {
      // Fail open on router errors.
    }
  }

  if (nextRouteKey !== state.lastRouteKey || invocationNum > state.turns) {
    writeTurnState(
      { turns: invocationNum || state.turns + 1, lastAnchoredAt: state.lastAnchoredAt || Date.now(), lastRouteKey: nextRouteKey },
      sessionId,
      workspaceDir
    );
  }

  if (chunks.length === 0) return {};
  return { injectSteps: [{ systemMessage: { systemMessage: chunks.join('\n\n') } }] };
}

function handlePreToolUse(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const { evaluatePreToolUse } = require('./ledger');
  return evaluatePreToolUse(
    String(data.toolCall?.name || ''),
    data.toolCall?.args || {},
    workspaceDir,
    sessionId,
    (rel) => resolveScriptModule(rel, workspaceDir),
    REPO_ROOT
  );
}

function handlePostToolUse(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const { recordPostToolUse } = require('./ledger');
  recordPostToolUse(String(data.toolCall?.name || ''), data.toolCall?.args || {}, data.error, workspaceDir, sessionId);
  return {};
}

function handleStop(data) {
  const workspaceDir = getWorkspace(data);
  const sessionId = getSessionId(data);
  const { evaluateStopGate } = require('./ledger');
  const reason = evaluateStopGate({
    workspaceDir,
    sessionId,
    loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
    alreadyContinuing: Boolean(data.continuationActive),
    reasonOk: !data.terminationReason || data.terminationReason === 'NO_TOOL_CALL',
  });
  return reason ? { decision: 'continue', reason } : { decision: 'allow' };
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
