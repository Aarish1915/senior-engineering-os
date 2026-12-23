#!/usr/bin/env node
/**
 * Git-aware project memory freshness tracker (`senior-skills sync`).
 * Accepts optional gitSnapshot from SessionStart to avoid duplicate git spawns.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SYNC_FILENAME = '.senior-skills-sync.json';

function gitExec(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 3000,
  }).trim();
}

function getSyncReport(root = process.cwd(), writeCheckpoint = false, options = {}) {
  const resolvedRoot = path.resolve(root);
  const syncPath = path.join(resolvedRoot, SYNC_FILENAME);

  let head = null;
  let branch = null;
  let dirty = [];
  if (options.gitSnapshot && options.gitSnapshot.isGit) {
    head = options.gitSnapshot.head;
    branch = options.gitSnapshot.branch;
    dirty = options.gitSnapshot.dirtyLines || [];
  } else {
    try {
      head = gitExec(resolvedRoot, ['rev-parse', 'HEAD']);
      branch = gitExec(resolvedRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
      const statusRaw = gitExec(resolvedRoot, ['status', '--short']);
      dirty = statusRaw ? statusRaw.split(/\r?\n/).filter(Boolean) : [];
    } catch {
      return { git: false, message: 'Memory Sync: Not a git repository (track changes manually in STATE.md).' };
    }
  }

  let prev = null;
  if (fs.existsSync(syncPath)) {
    try {
      prev = JSON.parse(fs.readFileSync(syncPath, 'utf8').replace(/^\uFEFF/, ''));
    } catch {
      prev = null;
    }
  }

  let changedSinceCheckpoint = [];
  if (prev && prev.lastVerifiedCommit && prev.lastVerifiedCommit !== head) {
    try {
      const diffRaw = gitExec(resolvedRoot, ['diff', '--name-only', `${prev.lastVerifiedCommit}..${head}`]);
      changedSinceCheckpoint = diffRaw ? diffRaw.split(/\r?\n/).filter(Boolean) : [];
    } catch {
      changedSinceCheckpoint = ['<history rewritten?>'];
    }
  }

  if (writeCheckpoint) {
    const record = { lastVerifiedCommit: head, branch, verifiedAt: new Date().toISOString() };
    fs.writeFileSync(syncPath, JSON.stringify(record, null, 2) + '\n', 'utf8');
    return {
      git: true,
      written: true,
      head,
      branch,
      dirtyCount: dirty.length,
      message: `Memory Sync: Saved verified checkpoint at ${branch}@${head.slice(0, 7)} (uncommitted: ${dirty.length}).`,
    };
  }

  const lines = [`Memory Sync: ${branch}@${head.slice(0, 7)} | Dirty: ${dirty.length}`];
  if (!prev) {
    lines.push('No checkpoint yet (`senior-skills sync --write` after green tests).');
  } else if (prev.lastVerifiedCommit === head && dirty.length === 0) {
    lines.push(`Clean & matches checkpoint (${prev.verifiedAt}).`);
  } else {
    if (changedSinceCheckpoint.length) {
      lines.push(`Since ${prev.lastVerifiedCommit.slice(0, 7)} (${changedSinceCheckpoint.length}): ${changedSinceCheckpoint.slice(0, 12).join(', ')}`);
    }
    if (dirty.length) {
      lines.push(`Dirty: ${dirty.slice(0, 12).join(', ')}`);
      if (dirty.length > 5 && !dirty.some((d) => d.includes('CURRENT_PLAN.md'))) {
        lines.push(`Scope Warning: ${dirty.length} dirty files without CURRENT_PLAN.md update (>5 rule).`);
      }
    }
  }

  return { git: true, written: false, head, branch, dirty, changedSinceCheckpoint, message: lines.join('\n') };
}

module.exports = { getSyncReport, SYNC_FILENAME };

if (require.main === module) {
  const args = process.argv.slice(2);
  const writeFlag = args.includes('--write');
  const target = args.find((a) => !a.startsWith('--')) || process.cwd();
  process.stdout.write(getSyncReport(target, writeFlag).message + '\n');
}
