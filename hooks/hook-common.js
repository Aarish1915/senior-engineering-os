'use strict';

/**
 * Shared helpers for anti-drift lifecycle hooks across Antigravity, Claude Code, Codex, and compatible runners.
 * Keep COMPACT_SKILL_LOCK ultra-concise & static-first for Gemini/Claude prompt caching.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const REPO_ROOT = path.resolve(__dirname, '..');

const COMPACT_SKILL_LOCK = [
  'SENIOR ENGINEERING SKILL LOCK (ALWAYS ACTIVE):',
  '1. HONESTY: Tag claims VERIFIED (ran/read), BELIEVED, or UNKNOWN. Never invent APIs/paths/tests; without command output, mark NOT VERIFIED.',
  '2. TURN-0: Read AGENTS.md/GOAL.md/STATE.md/CURRENT_PLAN.md/DECISIONS.md when present; check manifests & callers; stop after 2 failed fixes.',
  '3. LEAN & SAFE: Reuse repo helpers/stdlib first. Keep validation, parameterized SQL, BOLA checks, env secrets, error handling & tests intact.',
].join('\n');

const SUBAGENT_LOCK = [
  'SUBAGENT LOCK:',
  '1. Enforce VERIFIED/BELIEVED/UNKNOWN honesty and assigned specialist skill strictly.',
  '2. INDEPENDENT DISPROVE: Report CONTRADICTS_COORDINATOR with file:line proof if code/docs/tests disagree.',
  '3. Stay inside assigned file scope and return exact commands run + raw status.',
].join('\n');

function shortHash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 12);
}

let cachedStateDir = null;

function getStateDir() {
  if (cachedStateDir && !process.env.SENIOR_STATE_DIR && !process.env.CLAUDE_CONFIG_DIR) {
    return cachedStateDir;
  }
  const candidates = [
    process.env.SENIOR_STATE_DIR,
    process.env.CLAUDE_CONFIG_DIR,
    path.join(os.homedir(), '.senior-skills'),
    path.join(os.tmpdir(), 'senior-skills-state'),
  ].filter(Boolean);
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, `.probe-${process.pid}`);
      fs.writeFileSync(probe, '1', 'utf8');
      fs.unlinkSync(probe);
      cachedStateDir = dir;
      return dir;
    } catch {
      // Fall back to next writable state directory when home dir is read-only/sandboxed.
    }
  }
  return path.join(os.tmpdir(), 'senior-skills-state');
}

function getStateFile(sessionId = '', cwd = process.cwd()) {
  const base = getStateDir();
  const cwdKey = shortHash(path.resolve(cwd));
  const sessPart = sessionId ? `-${shortHash(sessionId)}` : '';
  return path.join(base, `turn-state-${cwdKey}${sessPart}.json`);
}

function readTurnState(sessionId = '', cwd = process.cwd()) {
  try {
    const raw = fs.readFileSync(getStateFile(sessionId, cwd), 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    return {
      turns: Number(parsed.turns || 0),
      lastAnchoredAt: Number(parsed.lastAnchoredAt || 0),
      lastRouteKey: String(parsed.lastRouteKey || ''),
    };
  } catch {
    return { turns: 0, lastAnchoredAt: 0, lastRouteKey: '' };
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

function resolveScriptModule(relPath, cwd = process.cwd()) {
  const candidates = [
    path.join(REPO_ROOT, relPath),
    cwd ? path.join(path.resolve(cwd), relPath) : null,
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return require(candidate);
    }
  }
  return null;
}

function resolveRepoMapModule(cwd = process.cwd()) {
  return resolveScriptModule(path.join('scripts', 'repo-map.js'), cwd);
}

function emitHookContext(hookEventName, additionalContext) {
  if (!additionalContext) return;
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName,
      additionalContext,
    },
  }));
}

function readStdinSafe(timeoutMs = 600) {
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
  shortHash,
  getStateFile,
  readTurnState,
  writeTurnState,
  resolveScriptModule,
  resolveRepoMapModule,
  emitHookContext,
  readStdinSafe,
};
