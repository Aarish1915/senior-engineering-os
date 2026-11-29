#!/usr/bin/env node
'use strict';

/**
 * SubagentStart hook for Claude Code / compatible runners.
 * Injects Core Skill Lock, Independent Disprove Mandate, and role-matched skills.
 */

const path = require('path');
const {
  REPO_ROOT,
  SUBAGENT_LOCK,
  emitHookContext,
  readStdinSafe,
  resolveScriptModule,
} = require('./hook-common');

async function main() {
  const raw = await readStdinSafe(300);
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  const promptText = String(data.prompt || data.agent_type || '').trim();
  const roleHint = String(data.agent_type || '').trim();
  let extra = '';
  try {
    const router = resolveScriptModule(path.join('scripts', 'skill-router.js'), data.cwd || process.cwd());
    if (router && (promptText || roleHint)) {
      const routed = router.classifyAndRoute(promptText || roleHint, {
        rootDir: REPO_ROOT,
        isSubagent: true,
        role: roleHint,
      });
      if (routed && !routed.skip && routed.compactDirective) {
        extra = `\n\n${routed.compactDirective}`;
      }
    }
  } catch {
    // Keep base SUBAGENT_LOCK if router unavailable.
  }

  emitHookContext('SubagentStart', `${SUBAGENT_LOCK}${extra}`);
}

main().then(() => process.exit(0));
