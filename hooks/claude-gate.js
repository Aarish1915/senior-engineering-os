#!/usr/bin/env node
'use strict';

/**
 * Claude Code unified PreToolUse / PostToolUse / Stop gate entrypoint (`hooks/claude-hooks.json`).
 * Shares core policy logic with Antigravity (`hooks/ledger.js`).
 */

const {
  REPO_ROOT,
  readStdinSafe,
  resolveScriptModule,
} = require('./hook-common');
const {
  evaluatePreToolUse,
  recordPostToolUse,
  evaluateStopGate,
} = require('./ledger');

async function main() {
  const eventArg = process.argv[2] || '';
  const raw = await readStdinSafe(500);
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  const workspaceDir = data.cwd || process.cwd();
  const sessionId = String(data.session_id || '');
  const eventName = eventArg || String(data.hook_event_name || '');
  const toolName = String(data.tool_name || '');
  const toolInput = data.tool_input || {};

  if (eventName === 'PreToolUse') {
    const res = evaluatePreToolUse(
      toolName,
      toolInput,
      workspaceDir,
      sessionId,
      (rel) => resolveScriptModule(rel, workspaceDir),
      REPO_ROOT
    );
    if (res.decision === 'deny') {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: res.reason,
        },
      }));
      return;
    }
    if (res.decision === 'ask') {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: res.reason,
        },
      }));
      return;
    }
    process.stdout.write('{}');
    return;
  }

  if (eventName === 'PostToolUse') {
    const failed = data.tool_response && data.tool_response.is_error ? 'tool error' : '';
    recordPostToolUse(toolName, toolInput, failed, workspaceDir, sessionId);
    process.stdout.write('{}');
    return;
  }

  if (eventName === 'Stop') {
    const reason = evaluateStopGate({
      workspaceDir,
      sessionId,
      loadMod: (rel) => resolveScriptModule(rel, workspaceDir),
      alreadyContinuing: Boolean(data.stop_hook_active),
      reasonOk: true,
    });
    process.stdout.write(JSON.stringify(reason ? { decision: 'block', reason } : {}));
    return;
  }

  process.stdout.write('{}');
}

main().then(() => process.exit(0));
