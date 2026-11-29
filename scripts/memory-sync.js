#!/usr/bin/env node
/**
 * Git-aware project memory freshness tracker (`senior-skills sync`).
 * Compares current git HEAD and dirty working tree against the last verified
 * checkpoint commit so resumed sessions know immediately what changed.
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

function getSyncReport(root = process.cwd(), writeCheckpoint = false) {
  const resolvedRoot = path.resolve(root);
  const syncPath = path.join(resolvedRoot, SYNC_FILENAME);

  let head = null;
  let branch = null;
  let dirty = [];
  try {
    head = gitExec(resolvedRoot, ['rev-parse', 'HEAD']);
    branch = gitExec(resolvedRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
    const statusRaw = gitExec(resolvedRoot, ['status', '--short']);
    dirty = statusRaw ? statusRaw.split(/\r?\n/).filter(Boolean) : [];
  } catch {
    return { git: false, message: 'Memory Sync: Not a git repository (track changes manually in STATE.md).' };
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
      changedSinceCheckpoint = ['<unable to diff from previous commit — history rewritten?>'];
    }
  }

  if (writeCheckpoint) {
    const record = {
      lastVerifiedCommit: head,
      branch,
      verifiedAt: new Date().toISOString(),
    };
    fs.writeFileSync(syncPath, JSON.stringify(record, null, 2) + '\n', 'utf8');
    return {
      git: true,
      written: true,
      head,
      branch,
      dirtyCount: dirty.length,
      message: `Memory Sync: Saved verified checkpoint at ${branch}@${head.slice(0, 7)} (uncommitted files: ${dirty.length}).`,
    };
  }

  const lines = [
    `Memory Sync: ${branch}@${head.slice(0, 7)} | Uncommitted changes: ${dirty.length}`,
  ];
  if (!prev) {
    lines.push('No prior verified checkpoint recorded (run `senior-skills sync --write` after passing tests).');
  } else if (prev.lastVerifiedCommit === head && dirty.length === 0) {
    lines.push(`Workspace clean and matches last verified checkpoint (${prev.verifiedAt}).`);
  } else {
    if (changedSinceCheckpoint.length) {
      lines.push(`Committed changes since ${prev.lastVerifiedCommit.slice(0, 7)} (${changedSinceCheckpoint.length}): ${changedSinceCheckpoint.slice(0, 15).join(', ')}`);
    }
    if (dirty.length) {
      lines.push(`Dirty working files: ${dirty.slice(0, 15).join(', ')}`);
      if (dirty.length > 5 && !dirty.some((d) => d.includes('CURRENT_PLAN.md'))) {
        lines.push(`Scope Warning: ${dirty.length} dirty files changed without updating CURRENT_PLAN.md (>5 file scope rule).`);
      }
    }
  }

  return {
    git: true,
    written: false,
    head,
    branch,
    dirty,
    changedSinceCheckpoint,
    message: lines.join('\n'),
  };
}

module.exports = { getSyncReport, SYNC_FILENAME };

if (require.main === module) {
  const args = process.argv.slice(2);
  const writeFlag = args.includes('--write');
  const target = args.find((a) => !a.startsWith('--')) || process.cwd();
  const res = getSyncReport(target, writeFlag);
  process.stdout.write(res.message + '\n');
}
