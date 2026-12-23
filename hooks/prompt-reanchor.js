#!/usr/bin/env node
'use strict';

/**
 * UserPromptSubmit anti-drift & auto-routing hook for Claude Code & Codex.
 * v5.0: 15-turn re-anchor interval & zero duplicate route re-emission.
 */

const path = require('path');
const {
  COMPACT_SKILL_LOCK,
  REPO_ROOT,
  emitHookContext,
  readStdinSafe,
  readTurnState,
  writeTurnState,
  resolveScriptModule,
} = require('./hook-common');

const TRIGGER_RE = /\b(reanchor|brownfield|full\s+audit|company\s+mode)\b/i;
const REANCHOR_INTERVAL = Number(process.env.SENIOR_REANCHOR_TURNS || 15);

async function main() {
  const raw = await readStdinSafe(500);
  let prompt = '';
  let sessionId = '';
  let workspaceDir = process.cwd();
  try {
    const parsed = JSON.parse(raw || '{}');
    prompt = String(parsed.prompt || '');
    sessionId = String(parsed.session_id || '');
    workspaceDir = parsed.cwd || process.cwd();
  } catch {
    prompt = raw || '';
  }

  const state = readTurnState(sessionId, workspaceDir);
  const nextTurns = (state.turns || 0) + 1;
  const shouldReanchor = nextTurns % REANCHOR_INTERVAL === 0 || TRIGGER_RE.test(prompt);

  const chunks = [];
  if (shouldReanchor) {
    chunks.push(`[RE-ANCHOR — Turn ${nextTurns}]\n${COMPACT_SKILL_LOCK}`);
  }

  let nextRouteKey = state.lastRouteKey || '';
  if (prompt) {
    try {
      const router = resolveScriptModule(path.join('scripts', 'skill-router.js'), workspaceDir);
      if (router) {
        const routed = router.classifyAndRoute(prompt, { rootDir: REPO_ROOT });
        if (!routed.skip && routed.compactDirective) {
          const key = `${routed.tier}:${routed.skills.join(',')}`;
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

  writeTurnState({ turns: nextTurns, lastAnchoredAt: state.lastAnchoredAt || Date.now(), lastRouteKey: nextRouteKey }, sessionId, workspaceDir);

  if (chunks.length > 0) {
    emitHookContext('UserPromptSubmit', chunks.join('\n\n'));
  }
}

main().then(() => process.exit(0));
