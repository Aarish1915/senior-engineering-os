#!/usr/bin/env node
'use strict';

/**
 * UserPromptSubmit anti-drift hook.
 * Re-injects the compact Skill Lock every 5 turns (scoped per repo + session)
 * OR whenever the user triggers audit, company, verify, ship, or reanchor workflows.
 */

const {
  COMPACT_SKILL_LOCK,
  emitHookContext,
  readStdinSafe,
  readTurnState,
  writeTurnState,
} = require('./hook-common');

const TRIGGER_RE = /\b(audit|company|reanchor|verify|ship|migrate|security|refactor|cto|ceo|brownfield)\b/i;
const REANCHOR_INTERVAL = Number(process.env.SENIOR_REANCHOR_TURNS || 5);

async function main() {
  const raw = await readStdinSafe(600);
  let prompt = '';
  let sessionId = '';
  try {
    const parsed = JSON.parse(raw || '{}');
    prompt = String(parsed.prompt || '');
    sessionId = String(parsed.session_id || '');
  } catch {
    prompt = raw || '';
  }

  const state = readTurnState(sessionId, process.cwd());
  const nextTurns = (state.turns || 0) + 1;
  writeTurnState({ turns: nextTurns, lastAnchoredAt: state.lastAnchoredAt || Date.now() }, sessionId, process.cwd());

  const shouldReanchor = nextTurns % REANCHOR_INTERVAL === 0 || TRIGGER_RE.test(prompt);
  if (shouldReanchor) {
    const note = `[ANTI-DRIFT RE-ANCHOR — Turn ${nextTurns}]\n${COMPACT_SKILL_LOCK}`;
    emitHookContext('UserPromptSubmit', note);
  }
}

main().then(() => process.exit(0));
