'use strict';

/**
 * Shared mechanical enforcement ledger & graduated gate evaluator for Antigravity & Claude Code.
 * v5.0:
 *   - Shared gitSnapshot builder (cuts 7 git subprocess spawns at SessionStart down to <=2)
 *   - Ignores out-of-workspace & brain/scratch paths in PostToolUse/Stop
 *   - Zero-token PostToolUse syntax check on edited .json / .js / .mjs / .cjs files
 *   - Prefix-cache-friendly static-first SessionStart summary
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { getStateFile, shortHash, COMPACT_SKILL_LOCK, SUBAGENT_LOCK } = require('./hook-common');

const CODE_FILE_RE = /\.(js|jsx|mjs|cjs|ts|tsx|py|go|rs|java|kt|rb|php|cs|sql|prisma)$/i;
const JS_SYNTAX_RE = /\.(js|mjs|cjs)$/i;
const READ_TOOL_RE = /^(?:read_file|view_file|Read)$/i;
const EDIT_TOOL_RE = /^(?:edit_file|write_file|write_to_file|replace_file_content|multi_replace_file_content|Edit|Write|MultiEdit)$/i;
const OVERWRITE_TOOL_RE = /^(?:write_file|write_to_file|Write)$/i;
const CMD_TOOL_RE = /^(?:run_command|Bash)$/i;
const SUBAGENT_TOOL_RE = /^(?:invoke_subagent|Task|Agent)$/i;

const VERIFY_CMD_RE = /\b(verify\.mjs|verify\.js|npm\s+(?:run\s+)?(?:test|verify|build|lint|typecheck|check)|pnpm\s+(?:test|run\s+(?:verify|build|lint|test))|yarn\s+(?:test|verify|build)|pytest|python\s+-m\s+(?:pytest|unittest)|go\s+test|cargo\s+test|cargo\s+check|vitest|jest|playwright|tsc\b|eslint\b|bin[\\/]cli\.js\s+(?:eval|verify|scan|bench))\b/i;
const DANGEROUS_CMD_RE = /\b(rm\s+-rf\s+(?:\/|~|\*|\.)|git\s+push\s+[^\n]*--force(?!-with-lease)|git\s+reset\s+--hard|drop\s+(?:database|table)|truncate\s+table)\b/i;
const ENV_SECRET_FILE_RE = /(?:^|\/)\.env(?:\.[^/]+)?$/i;
const SAFE_ENV_TEMPLATE_RE = /\.(?:example|sample|template)$/i;
const SCRATCH_PATH_RE = /\/\.gemini\/[^/]+\/brain\/[^/]+\/scratch\//i;

function normalizeFilePath(filePath, workspaceDir = process.cwd()) {
  if (!filePath) return '';
  const abs = path.isAbsolute(filePath) ? path.normalize(filePath) : path.resolve(workspaceDir, filePath);
  return process.platform === 'win32' ? abs.toLowerCase() : abs;
}

function isInsideWorkspace(rawTarget, workspaceDir = process.cwd()) {
  if (!rawTarget) return false;
  const resolved = path.resolve(workspaceDir, rawTarget);
  const resolvedPosix = resolved.replace(/\\/g, '/');
  if (SCRATCH_PATH_RE.test(resolvedPosix)) return false;
  const rel = path.relative(workspaceDir, resolved).replace(/\\/g, '/');
  return Boolean(rel) && !rel.startsWith('../') && rel !== '..' && !path.isAbsolute(rel);
}

function readGitHeadDirect(root) {
  try {
    const headPath = path.join(root, '.git', 'HEAD');
    if (!fs.existsSync(headPath)) return null;
    const content = fs.readFileSync(headPath, 'utf8').trim();
    if (content.startsWith('ref:')) {
      const refRel = content.slice(4).trim();
      const branch = refRel.replace(/^refs\/heads\//, '');
      const refFile = path.join(root, '.git', refRel);
      if (fs.existsSync(refFile)) {
        return { head: fs.readFileSync(refFile, 'utf8').trim(), branch };
      }
      const packed = path.join(root, '.git', 'packed-refs');
      if (fs.existsSync(packed)) {
        for (const line of fs.readFileSync(packed, 'utf8').split(/\r?\n/)) {
          if (line.endsWith(` ${refRel}`)) {
            return { head: line.split(/\s+/)[0], branch };
          }
        }
      }
      return null;
    }
    if (/^[0-9a-f]{40}$/i.test(content)) {
      return { head: content, branch: 'HEAD' };
    }
  } catch {
    return null;
  }
  return null;
}

function collectGitSnapshot(root) {
  const direct = readGitHeadDirect(root);
  if (!direct) return { isGit: false, head: '', branch: '', statusRaw: '', statusHash: '', dirtyFiles: [], dirtyDirs: new Set(), trackedFiles: null };
  let statusRaw = '';
  let trackedFiles = null;
  try {
    statusRaw = execFileSync('git', ['status', '--short'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    });
    const lsRaw = execFileSync('git', ['ls-files'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2500,
      maxBuffer: 16 * 1024 * 1024,
    });
    trackedFiles = lsRaw.split(/\r?\n/).filter(Boolean);
  } catch {
    return { isGit: false, head: '', branch: '', statusRaw: '', statusHash: '', dirtyFiles: [], dirtyDirs: new Set(), trackedFiles: null };
  }
  const dirtyLines = statusRaw.split(/\r?\n/).filter(Boolean);
  const dirtyFiles = dirtyLines.map((l) => l.slice(3).trim().replace(/^"(.*)"$/, '$1').replace(/\\/g, '/'));
  const dirtyDirs = new Set(dirtyFiles.map((f) => (path.dirname(f) === '.' ? '.' : path.dirname(f))));
  return {
    isGit: true,
    head: direct.head,
    branch: direct.branch,
    statusRaw,
    statusHash: shortHash(statusRaw),
    dirtyLines,
    dirtyFiles,
    dirtyDirs,
    trackedFiles,
  };
}

function getLedgerFile(sessionId = '', cwd = process.cwd()) {
  return getStateFile(sessionId, cwd).replace(/turn-state-/, 'ledger-');
}

function readLedger(sessionId = '', cwd = process.cwd()) {
  try {
    const raw = fs.readFileSync(getLedgerFile(sessionId, cwd), 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    return {
      readFiles: Array.isArray(parsed.readFiles) ? parsed.readFiles : [],
      dirtyCodeFiles: Array.isArray(parsed.dirtyCodeFiles) ? parsed.dirtyCodeFiles : [],
      syntaxErrors: parsed.syntaxErrors && typeof parsed.syntaxErrors === 'object' ? parsed.syntaxErrors : {},
      verifyPending: Boolean(parsed.verifyPending),
      lastVerifyCmd: String(parsed.lastVerifyCmd || ''),
      lastVerifyAt: Number(parsed.lastVerifyAt || 0),
      stopContinuationCount: Number(parsed.stopContinuationCount || 0),
    };
  } catch {
    return {
      readFiles: [],
      dirtyCodeFiles: [],
      syntaxErrors: {},
      verifyPending: false,
      lastVerifyCmd: '',
      lastVerifyAt: 0,
      stopContinuationCount: 0,
    };
  }
}

function writeLedger(ledger, sessionId = '', cwd = process.cwd()) {
  try {
    const target = getLedgerFile(sessionId, cwd);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(ledger), 'utf8');
  } catch {
    // Non-fatal ledger write failure; never block host loop.
  }
}

function resetLedger(sessionId = '', cwd = process.cwd()) {
  writeLedger({
    readFiles: [],
    dirtyCodeFiles: [],
    syntaxErrors: {},
    verifyPending: false,
    lastVerifyCmd: '',
    lastVerifyAt: 0,
    stopContinuationCount: 0,
  }, sessionId, cwd);
}

function extractTargetPath(args = {}) {
  return String(args.Path || args.TargetFile || args.AbsolutePath || args.file_path || args.path || '').trim();
}

function extractWrittenText(args = {}) {
  const parts = [args.Content, args.Replacement, args.CodeContent, args.ReplacementContent, args.new_string, args.content];
  if (Array.isArray(args.ReplacementChunks)) {
    for (const c of args.ReplacementChunks) {
      if (c && c.ReplacementContent) parts.push(c.ReplacementContent);
    }
  }
  return parts.filter(Boolean).join('\n');
}

function buildStartupSummary({ workspaceDir, sessionId, loadMod, maxScanHits = 5 }) {
  resetLedger(sessionId, workspaceDir);
  // Strict static-first order for Gemini/Claude prefix caching
  const parts = [COMPACT_SKILL_LOCK];
  const gitSnapshot = collectGitSnapshot(workspaceDir);

  try {
    const repoMap = loadMod(path.join('scripts', 'repo-map.js'));
    if (repoMap) {
      const mapOut = repoMap.buildRepoMap(workspaceDir, undefined, { gitSnapshot });
      if (mapOut) parts.push(mapOut);
    }
  } catch {
    // Fail open on map errors.
  }

  // Volatile state strictly at tail
  const hasGoal = fs.existsSync(path.join(workspaceDir, 'GOAL.md'));
  const hasState = fs.existsSync(path.join(workspaceDir, 'STATE.md'));
  if (!hasGoal && !hasState) {
    parts.push('Turn-0: No GOAL.md/STATE.md — apply spec/caller checks automatically.');
  }

  try {
    const memSync = loadMod(path.join('scripts', 'memory-sync.js'));
    if (memSync) {
      const syncRes = memSync.getSyncReport(workspaceDir, false, { gitSnapshot });
      if (syncRes && syncRes.message) parts.push(syncRes.message);
    }
  } catch {
    // Fail open on git sync errors.
  }

  try {
    const scanner = loadMod(path.join('scripts', 'repo-audit-scanner.js'));
    if (scanner) {
      const res = scanner.scanRepo(workspaceDir, { gitSnapshot });
      const urgent = res.findings.filter((f) => f.severity === 'P0' || f.severity === 'P1');
      if (urgent.length > 0) {
        const preview = urgent.slice(0, maxScanHits).map((f) => `- [${f.severity}] ${f.location} (${f.rule}): ${f.detail}`);
        parts.push(`Auto Pre-Scan (${urgent.length} P0/P1 across ${res.filesScanned} files):\n${preview.join('\n')}`);
      }
    }
  } catch {
    // Fail open on scanner errors.
  }

  return parts.join('\n\n');
}

function buildSubagentPromptOverwrite(args = {}, loadMod, repoRoot) {
  const prompt = String(args.Prompt || args.prompt || '').trim();
  if (!prompt || prompt.includes('SUBAGENT LOCK')) return null;

  const roleHint = String(args.Role || args.subagent_type || '').trim();
  let routeBlock = '';
  try {
    const router = loadMod(path.join('scripts', 'skill-router.js'));
    if (router) {
      const routed = router.classifyAndRoute(prompt, { rootDir: repoRoot, isSubagent: true, role: roleHint });
      if (routed && !routed.skip && routed.compactDirective) {
        routeBlock = `\n\n${routed.compactDirective}`;
      }
    }
  } catch {
    // Keep base SUBAGENT_LOCK if router unavailable.
  }

  const full = `${prompt}\n\n${SUBAGENT_LOCK}${routeBlock}`;
  return args.Prompt !== undefined ? { Prompt: full } : { prompt: full };
}

function evaluatePreToolUse(toolName, args = {}, workspaceDir = process.cwd(), sessionId = '', loadMod, repoRoot) {
  const strictMode = String(process.env.SENIOR_STRICT_GATES || 'graduated').toLowerCase();

  if (SUBAGENT_TOOL_RE.test(toolName)) {
    const overwrite = buildSubagentPromptOverwrite(args, loadMod, repoRoot);
    return overwrite ? { decision: 'allow', overwrite } : { decision: 'allow' };
  }

  if (strictMode === '0') return { decision: 'allow' };

  if (CMD_TOOL_RE.test(toolName)) {
    const cmd = String(args.CommandLine || args.command || '').trim();
    if (DANGEROUS_CMD_RE.test(cmd)) {
      return {
        decision: 'ask',
        reason: 'SAFETY GATE: Destructive git/filesystem/SQL command detected. Confirm branch, backups, and blast radius.',
      };
    }
    return { decision: 'allow' };
  }

  if (!EDIT_TOOL_RE.test(toolName)) return { decision: 'allow' };

  const rawTarget = extractTargetPath(args);
  const relTarget = rawTarget ? path.relative(workspaceDir, path.resolve(workspaceDir, rawTarget)).replace(/\\/g, '/') : '';
  if (relTarget && ENV_SECRET_FILE_RE.test(relTarget) && !SAFE_ENV_TEMPLATE_RE.test(relTarget)) {
    return {
      decision: 'deny',
      reason: `SECURITY GATE: Refusing direct agent write to ${relTarget}. Store secrets in env outside version control or update .env.example.`,
    };
  }

  const writtenText = extractWrittenText(args);
  if (writtenText && relTarget) {
    try {
      const scanner = loadMod(path.join('scripts', 'repo-audit-scanner.js'));
      if (scanner && typeof scanner.scanText === 'function') {
        const hits = scanner.scanText(relTarget, writtenText).filter((f) => f.rule === 'HARDCODED_SECRET');
        if (hits.length > 0) {
          return {
            decision: 'deny',
            reason: `SECURITY GATE: Hardcoded secret detected in proposed edit to ${relTarget} (${hits[0].detail}). Use process.env instead.`,
          };
        }
      }
    } catch {
      // Fail open on scanner load errors.
    }
  }

  if (rawTarget) {
    const targetAbs = path.resolve(workspaceDir, rawTarget);
    const norm = normalizeFilePath(rawTarget, workspaceDir);
    if (CODE_FILE_RE.test(norm) && fs.existsSync(targetAbs)) {
      const ledger = readLedger(sessionId, workspaceDir);
      const wasRead = ledger.readFiles.includes(norm);
      if (!wasRead) {
        const isFullOverwrite = OVERWRITE_TOOL_RE.test(toolName) && args.Append !== true;
        if (isFullOverwrite) {
          try {
            const existingLines = fs.readFileSync(targetAbs, 'utf8').split(/\r?\n/).length;
            if (existingLines > 40) {
              return {
                decision: 'deny',
                reason: `READ-BEFORE-OVERWRITE GATE: ${relTarget} has ${existingLines} lines and was not read in this session. Read it first or use a surgical edit so working edge cases are not destroyed.`,
              };
            }
          } catch {
            // Fall through if unreadable.
          }
        } else if (strictMode === 'all') {
          return {
            decision: 'deny',
            reason: `READ-BEFORE-WRITE GATE (SENIOR_STRICT_GATES=all): Read ${relTarget} first before editing.`,
          };
        }
      }
    }
  }

  return { decision: 'allow' };
}

function quickSyntaxCheck(targetAbs) {
  try {
    if (!fs.existsSync(targetAbs) || fs.statSync(targetAbs).size > 200000) return null;
    if (/\.json$/i.test(targetAbs)) {
      JSON.parse(fs.readFileSync(targetAbs, 'utf8').replace(/^\uFEFF/, ''));
      return null;
    }
    if (JS_SYNTAX_RE.test(targetAbs)) {
      execFileSync(process.execPath, ['--check', targetAbs], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 1500 });
      return null;
    }
  } catch (err) {
    return String(err.stderr || err.message || 'Syntax error').trim().split(/\r?\n/).slice(0, 3).join(' ');
  }
  return null;
}

function recordPostToolUse(toolName, args = {}, errorMsg, workspaceDir = process.cwd(), sessionId = '') {
  if (errorMsg) return;
  const ledger = readLedger(sessionId, workspaceDir);

  if (READ_TOOL_RE.test(toolName)) {
    const rawTarget = extractTargetPath(args);
    if (rawTarget) {
      const norm = normalizeFilePath(rawTarget, workspaceDir);
      if (!ledger.readFiles.includes(norm)) {
        ledger.readFiles = [...ledger.readFiles.slice(-199), norm];
        writeLedger(ledger, sessionId, workspaceDir);
      }
    }
    return;
  }

  if (EDIT_TOOL_RE.test(toolName)) {
    const rawTarget = extractTargetPath(args);
    if (!rawTarget || !isInsideWorkspace(rawTarget, workspaceDir)) return;
    const targetAbs = path.resolve(workspaceDir, rawTarget);
    const rel = path.relative(workspaceDir, targetAbs).replace(/\\/g, '/');

    let changed = false;
    const synErr = quickSyntaxCheck(targetAbs);
    if (synErr) {
      ledger.syntaxErrors[rel] = synErr;
      changed = true;
    } else if (ledger.syntaxErrors[rel]) {
      delete ledger.syntaxErrors[rel];
      changed = true;
    }

    if (CODE_FILE_RE.test(targetAbs)) {
      if (!ledger.dirtyCodeFiles.includes(rel)) {
        ledger.dirtyCodeFiles = [...ledger.dirtyCodeFiles.slice(-49), rel];
      }
      ledger.verifyPending = true;
      ledger.stopContinuationCount = 0;
      changed = true;
    }
    if (changed) writeLedger(ledger, sessionId, workspaceDir);
    return;
  }

  if (CMD_TOOL_RE.test(toolName)) {
    const cmd = String(args.CommandLine || args.command || '').trim();
    if (VERIFY_CMD_RE.test(cmd)) {
      ledger.verifyPending = false;
      ledger.lastVerifyCmd = cmd.slice(0, 120);
      ledger.lastVerifyAt = Date.now();
      ledger.stopContinuationCount = 0;
      writeLedger(ledger, sessionId, workspaceDir);
    }
  }
}

function evaluateStopGate({ workspaceDir = process.cwd(), sessionId = '', loadMod, alreadyContinuing = false, reasonOk = true }) {
  if (process.env.SENIOR_STRICT_GATES === '0' || alreadyContinuing || !reasonOk) {
    return null;
  }
  const ledger = readLedger(sessionId, workspaceDir);
  if (ledger.stopContinuationCount >= 1) return null;

  const synKeys = Object.keys(ledger.syntaxErrors);
  if (synKeys.length > 0) {
    ledger.stopContinuationCount += 1;
    writeLedger(ledger, sessionId, workspaceDir);
    const first = synKeys[0];
    return `SYNTAX GATE (senior-engineering-os): Syntax error detected in ${first}: ${ledger.syntaxErrors[first]}. Fix and re-verify before finishing.`;
  }

  if (!ledger.verifyPending || ledger.dirtyCodeFiles.length === 0) return null;

  let verifyCmd = null;
  try {
    const repoMap = loadMod(path.join('scripts', 'repo-map.js'));
    if (repoMap && typeof repoMap.detectStackAndVerify === 'function') {
      verifyCmd = repoMap.detectStackAndVerify(workspaceDir).verifyCmd;
    }
  } catch {
    verifyCmd = null;
  }

  if (!verifyCmd) return null;

  ledger.stopContinuationCount += 1;
  writeLedger(ledger, sessionId, workspaceDir);

  const fileList = ledger.dirtyCodeFiles.slice(0, 5).join(', ');
  return `VERIFICATION GATE (senior-engineering-os): Code changed (${fileList}) without running post-edit verification. Run \`${verifyCmd}\` and paste output — or state \`NOT VERIFIED\` explicitly if blocked.`;
}

module.exports = {
  CODE_FILE_RE,
  VERIFY_CMD_RE,
  isInsideWorkspace,
  collectGitSnapshot,
  getLedgerFile,
  readLedger,
  writeLedger,
  resetLedger,
  buildStartupSummary,
  buildSubagentPromptOverwrite,
  evaluatePreToolUse,
  recordPostToolUse,
  evaluateStopGate,
};
