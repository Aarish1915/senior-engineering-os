#!/usr/bin/env node
/**
 * Zero-LLM fast symbol, caller & BM25 line-slice locator (`senior-skills find`).
 * Returns top-5 ranked file:startLine-endLine hits inside a strict ~300-token budget
 * so agents jump straight to exact code instead of burning 5-10 grep/read turns.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { listSourceFiles } = require('./repo-map');

const SEARCH_EXT = /\.(js|jsx|mjs|cjs|ts|tsx|py|go|rs|rb|java|kt|php|swift|cs|sql|prisma|json|md|ya?ml)$/;
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|history|skills)(\/|$)/;
const DEF_RE = /^(?:export\s+(?:default\s+)?)?(?:async\s+)?(?:function\*?|class|const|let|var|def|func|type|interface|pub\s+(?:async\s+)?(?:fn|struct|enum))\s+([A-Za-z_$][\w$]*)/;
const DEFAULT_BUDGET = 1200;

function tokenize(text) {
  return [...new Set(String(text || '').toLowerCase().split(/[^a-z0-9_$-]+/).filter((t) => t.length >= 2))];
}

function fastFind(query, root = process.cwd(), options = {}) {
  const resolvedRoot = path.resolve(root);
  const budget = Number(options.budget || DEFAULT_BUDGET);
  const topK = Number(options.top || 5);
  const terms = tokenize(query);
  if (!terms.length) return { query, hits: [], output: 'Usage: senior-skills find "<symbol or keywords>" [dir]' };

  const files = listSourceFiles(resolvedRoot).filter((rel) => SEARCH_EXT.test(rel) && !SKIP_DIR.test(rel));
  const scored = [];
  const exactSym = String(query || '').trim().split(/\s+/)[0];
  const exactSymLower = exactSym.toLowerCase();

  for (const rel of files) {
    let text;
    try {
      const abs = path.join(resolvedRoot, rel);
      if (!fs.lstatSync(abs).isFile() || fs.statSync(abs).size > 300000) continue;
      text = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }

    const lines = text.split(/\r?\n/);
    const relLower = rel.toLowerCase();
    let score = 0;
    let bestLine = -1;
    let bestLineScore = 0;
    const matchLines = [];

    for (const t of terms) {
      if (relLower.includes(t)) score += 3;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lower = line.toLowerCase();
      let ls = 0;
      for (const t of terms) {
        if (lower.includes(t)) ls += 1;
      }
      if (!ls) continue;

      const defMatch = line.trim().match(DEF_RE);
      if (defMatch && defMatch[1].toLowerCase() === exactSymLower) {
        ls += 15;
      } else if (new RegExp(`\\b${exactSym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(line)) {
        if (/(?:module\.exports|exports\.|function\s+|def\s+|func\s+)/.test(line)) ls += 10;
        else ls += 2;
      }

      if (ls > bestLineScore) {
        bestLineScore = ls;
        bestLine = i;
      }
      score += ls;
      if (matchLines.length < 4) matchLines.push(i + 1);
    }

    if (score > 0 && bestLine >= 0) {
      const start = Math.max(1, bestLine + 1);
      const end = Math.min(lines.length, start + 14);
      const snippet = lines[bestLine].trim().slice(0, 110);
      scored.push({ file: rel, score, range: `${start}-${end}`, line: start, matchLines, snippet });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
  const topHits = scored.slice(0, topK);

  if (!topHits.length) {
    return { query, hits: [], output: `No matches found for "${query}".` };
  }

  const outLines = [`Matches for "${query}" (${scored.length} files, top ${topHits.length}):`];
  let used = outLines[0].length;
  for (const h of topHits) {
    const line = `- ${h.file}:${h.range} (score ${h.score}, lines ${h.matchLines.join(',')}) | ${h.snippet}`;
    if (used + line.length + 1 > budget) break;
    outLines.push(line);
    used += line.length + 1;
  }

  return { query, hits: topHits, output: outLines.join('\n') };
}

module.exports = { fastFind };

if (require.main === module) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const pos = args.filter((a) => a !== '--json');
  const query = pos[0] || '';
  const target = pos[1] || process.cwd();
  const res = fastFind(query, target);
  process.stdout.write((asJson ? JSON.stringify(res, null, 2) : res.output) + '\n');
}
