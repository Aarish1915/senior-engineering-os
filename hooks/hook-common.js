'use strict';

/**
 * Shared helpers for anti-drift lifecycle hooks across Claude Code, Codex, Qoder, and compatible runners.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const REPO_ROOT = path.resolve(__dirname, '..');

const COMPACT_SKILL_LOCK = [
  'SENIOR ENGINEERING SKILL LOCK (ALWAYS ACTIVE):',
  '1. EPISTEMIC HONESTY: Use only VERIFIED (ran/read), BELIEVED (unverified), or UNKNOWN. Never invent APIs, paths, or passing tests. Without command output, state NOT VERIFIED.',
  '2. TURN-0 & ANTI-DRIFT: Read AGENTS.md, GOAL.md, STATE.md, CURRENT_PLAN.md, DECISIONS.md, and LESSONS_LEARNED.md when present. Re-read any file before editing; never destroy working invariants or callers.',
  '3. REUSE FIRST: Check scripts/repo-map.js or graphify-out/ before writing new code. Keep diffs minimal without ever cutting validation, security (parameterized SQL, ownership/BOLA checks, env secrets), tests, or error handling.',
  '4. COMPANY DISCIPLINE: Match task domain to its specialist role (roles/senior-*.md). Stop after 2 failed verification attempts on the same issue, log in MISTAKES.md, and report.',
].join('\n');

const SUBAGENT_LOCK = [
  'SUBAGENT SPECIALIST LOCK (MANDATORY):',
  '1. You are bound by core/anti-hallucination.md, core/evidence-based-reasoning.md, and rules/non-negotiables.md.',
  '2. Apply your assigned specialist role skill strictly (architecture, backend, DB, frontend, security, QA, DevOps).',
  '3. INDEPENDENT DISPROVE MANDATE: Do NOT blindly echo or approve the coordinator if repo files, tests, security, or official docs contradict their assumption — cite exact file:line proof and report CONTRADICTS_COORDINATOR.',
  '4. Stay strictly inside your assigned file scope and end with exact commands run and raw verification status.',
].join('\n');

function shortHash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 12);
}

function getStateFile(sessionId = '', cwd = process.cwd()) {
  const base = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.senior-skills');
  const cwdKey = shortHash(path.resolve(cwd));
  const sessPart = sessionId ? `-${shortHash(sessionId)}` : '';
  return path.join(base, `turn-state-${cwdKey}${sessPart}.json`);
}

function readTurnState(sessionId = '', cwd = process.cwd()) {
  try {
    const raw = fs.readFileSync(getStateFile(sessionId, cwd), 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch {
    return { turns: 0, lastAnchoredAt: 0 };
  }
}

function writeTurnState(state, sessionId = '', cwd = process.cwd()) {
  try {
    const target = getStateFile(sessionId, cwd);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(state), 'utf8');
  } catch {
    // Best-effort turn counter; never crash host hook lifecycle.
  }
}

function resolveRepoMapModule(cwd = process.cwd()) {
  const candidates = [
    path.join(path.resolve(cwd), 'scripts', 'repo-map.js'),
    path.join(REPO_ROOT, 'scripts', 'repo-map.js'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return require(candidate);
    }
  }
  return null;
}

function emitHookContext(hookEventName, additionalContext) {
  if (!additionalContext) return;
  const payload = {
    hookSpecificOutput: {
      hookEventName,
      additionalContext,
    },
  };
  process.stdout.write(JSON.stringify(payload));
}

function readStdinSafe(timeoutMs = 800) {
  return new Promise((resolve) => {
    let raw = '';
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(raw.replace(/^\uFEFF/, ''));
    };
    try {
      if (process.stdin.isTTY) return finish();
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (chunk) => { raw += chunk; });
      process.stdin.on('end', finish);
      process.stdin.on('error', finish);
      setTimeout(finish, timeoutMs);
    } catch {
      finish();
    }
  });
}

module.exports = {
  REPO_ROOT,
  COMPACT_SKILL_LOCK,
  SUBAGENT_LOCK,
  getStateFile,
  readTurnState,
  writeTurnState,
  resolveRepoMapModule,
  emitHookContext,
  readStdinSafe,
};
