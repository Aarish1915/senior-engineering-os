#!/usr/bin/env node
/**
 * Generates skills-index.json from YAML frontmatter across all skill layers.
 * Enables fast progressive-disclosure routing with minimal token overhead.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CATEGORIES = ['core', 'roles', 'domains', 'workflows', 'quality', 'meta'];

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      data[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
    }
  }
  return data;
}

function buildSkillsIndex(root = ROOT) {
  const skills = [];
  for (const cat of CATEGORIES) {
    const dir = path.join(root, cat);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
    for (const file of files) {
      const rel = `${cat}/${file}`;
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const fm = parseFrontmatter(raw);
      skills.push({
        name: fm.name || file.replace(/\.md$/, ''),
        category: fm.category || cat,
        path: rel,
        description: fm.description || '',
        approxTokens: Math.round(raw.length / 4),
      });
    }
  }

  const bundlesDir = path.join(root, 'bundles');
  const bundles = fs.existsSync(bundlesDir)
    ? fs.readdirSync(bundlesDir).filter((f) => f.endsWith('.md')).sort().map((f) => ({
        name: f.replace(/\.md$/, ''),
        path: `bundles/${f}`,
      }))
    : [];

  return {
    version: '3.0.0',
    totalSkills: skills.length,
    totalBundles: bundles.length,
    skills,
    bundles,
  };
}

module.exports = { buildSkillsIndex };

if (require.main === module) {
  const index = buildSkillsIndex(ROOT);
  const outPath = path.join(ROOT, 'skills-index.json');
  fs.writeFileSync(outPath, JSON.stringify(index, null, 2) + '\n', 'utf8');
  console.log(`Generated skills-index.json (${index.totalSkills} skills, ${index.totalBundles} bundles)`);
}
