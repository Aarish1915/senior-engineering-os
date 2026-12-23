#!/usr/bin/env node
/**
 * Zero-LLM SWE-agent ACI log & tool-output pruner (`senior-skills prune`).
 * Strips ANSI codes, redacts secrets/PII, deduplicates repeated error lines,
 * drops INFO/DEBUG noise, and fits failing assertions/stack traces into a tight budget.
 */

'use strict';

const fs = require('fs');

const ANSI_RE = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const HIGH_SIGNAL_RE = /\b(FAIL|FAILED|ERROR|EXCEPTION|TRACEBACK|ASSERTIONERROR|TYPEERROR|SYNTAXERROR|REFERENCEERROR|PANIC|FATAL|DENIED|EPERM|ENOENT|TIMEOUT|EXIT\s+(?:CODE|STATUS)\s+[1-9]|AT\s+[\w./\\-]+:\d+:\d+)\b/i;
const NOISE_RE = /^\s*(?:INFO|DEBUG|TRACE|VERBOSE|PASS\b|✓|ok\b|\d+%\s|\.\.\.)/i;
const SECRET_PATTERNS = [
  [/(?:sk-(?:live|proj|test)-[A-Za-z0-9]{12,}|AKIA[0-9A-Z]{16})/g, '[REDACTED_KEY]'],
  [/Bearer\s+[A-Za-z0-9._~+/=-]{16,}/gi, 'Bearer [REDACTED_TOKEN]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]'],
];

function redact(line) {
  let out = String(line || '').replace(ANSI_RE, '');
  for (const [re, rep] of SECRET_PATTERNS) {
    out = out.replace(re, rep);
  }
  return out;
}

function pruneLog(rawText, options = {}) {
  const budget = Number(options.budget || 1800);
  const rawLines = String(rawText || '').split(/\r?\n/);
  if (rawLines.length <= 20 && rawText.length <= budget) {
    return rawLines.map(redact).join('\n');
  }

  const counts = new Map();
  const signalOrder = [];
  let droppedNoise = 0;

  for (const raw of rawLines) {
    const line = redact(raw).trimEnd();
    if (!line.trim()) continue;
    const key = line.trim().slice(0, 180);
    if (HIGH_SIGNAL_RE.test(line)) {
      if (!counts.has(key)) {
        counts.set(key, 1);
        signalOrder.push(key);
      } else {
        counts.set(key, counts.get(key) + 1);
      }
    } else if (NOISE_RE.test(line)) {
      droppedNoise++;
    } else {
      droppedNoise++;
    }
  }

  const header = `[log-prune] ${rawLines.length} lines -> ${signalOrder.length} unique signal lines (${droppedNoise} noise/info lines dropped)`;
  const out = [header];
  let used = header.length;

  const selected = signalOrder.length > 0 ? signalOrder : rawLines.slice(-10).map((l) => redact(l).trim());
  for (const key of selected) {
    const n = counts.get(key) || 1;
    const suffix = n > 1 ? ` (x${n})` : '';
    const line = `${key.slice(0, 200)}${suffix}`;
    if (used + line.length + 1 > budget) {
      out.push(`... (${selected.length - out.length + 1} more signal lines truncated for budget)`);
      break;
    }
    out.push(line);
    used += line.length + 1;
  }

  return out.join('\n');
}

module.exports = { pruneLog, redact };

if (require.main === module) {
  const args = process.argv.slice(2);
  const bIdx = args.indexOf('--budget');
  const budget = bIdx !== -1 && args[bIdx + 1] ? Number(args[bIdx + 1]) : 1800;
  const fileArg = args.find((a, i) => !a.startsWith('--') && (bIdx === -1 || i !== bIdx + 1));

  if (fileArg && fs.existsSync(fileArg)) {
    process.stdout.write(pruneLog(fs.readFileSync(fileArg, 'utf8'), { budget }) + '\n');
  } else {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => { data += c; });
    process.stdin.on('end', () => {
      process.stdout.write(pruneLog(data, { budget }) + '\n');
    });
  }
}
