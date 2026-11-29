#!/usr/bin/env node
'use strict';

/**
 * SessionStart / Post-Compact activation hook.
 * Injects the compact Senior Engineering Skill Lock plus a fast zero-LLM codebase map
 * on startup, resume, clear, or context compaction so rules never get forgotten.
 */

const {
  COMPACT_SKILL_LOCK,
  emitHookContext,
  readStdinSafe,
  resolveRepoMapModule,
  writeTurnState,
} = require('./hook-common');

async function main() {
  const raw = await readStdinSafe(300);
  let sessionId = '';
  try {
    sessionId = String(JSON.parse(raw || '{}').session_id || '');
  } catch {
    sessionId = '';
  }

  writeTurnState({ turns: 0, lastAnchoredAt: Date.now() }, sessionId, process.cwd());

  let context = COMPACT_SKILL_LOCK;
  if (process.env.SENIOR_SKILLS_NO_MAP !== '1') {
    try {
      const repoMapMod = resolveRepoMapModule(process.cwd());
      if (repoMapMod) {
        const mapText = repoMapMod.buildRepoMap(process.cwd());
        if (mapText) context += '\n\n' + mapText;
      }
    } catch {
      // Fail open: never block session startup if cwd mapping cannot run.
    }
  }

  emitHookContext('SessionStart', context);
}

main().then(() => process.exit(0));
