#!/usr/bin/env node
'use strict';

/**
 * SessionStart / Post-Compact activation hook for Claude Code & Codex.
 * Injects the compact Senior Engineering Skill Lock, diff-first codebase map,
 * memory-sync status, Turn-0 notice, and P0/P1 pre-scan hints.
 */

const {
  emitHookContext,
  readStdinSafe,
  resolveScriptModule,
  writeTurnState,
} = require('./hook-common');
const { buildStartupSummary } = require('./ledger');

async function main() {
  const raw = await readStdinSafe(300);
  let sessionId = '';
  let workspaceDir = process.cwd();
  try {
    const parsed = JSON.parse(raw || '{}');
    sessionId = String(parsed.session_id || '');
    workspaceDir = parsed.cwd || process.cwd();
  } catch {
    sessionId = '';
  }

  writeTurnState({ turns: 0, lastAnchoredAt: Date.now(), lastRouteKey: '' }, sessionId, workspaceDir);
  const context = buildStartupSummary({
    workspaceDir,
    sessionId,
    loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
  });
  emitHookContext('SessionStart', context);
}

main().then(() => process.exit(0));
