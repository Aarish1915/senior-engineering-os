#!/usr/bin/env node
/**
 * Builds standard `skills/<name>/SKILL.md` exports for all 75 skills
 * (required by `npx skills add`, Antigravity plugins, Gemini CLI extensions,
 * Claude Code plugins, and Codex) and refreshes `skills-index.json`.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { buildSkillsIndex } = require('./build-index');

const ROOT = path.resolve(__dirname, '..');
const CATEGORIES = ['core', 'roles', 'domains', 'workflows', 'quality', 'meta'];

function exportAllSkills(root = ROOT) {
  const skillsOutDir = path.join(root, 'skills');
  fs.mkdirSync(skillsOutDir, { recursive: true });

  const exportedNames = new Set();
  let count = 0;

  for (const cat of CATEGORIES) {
    const srcDir = path.join(root, cat);
    if (!fs.existsSync(srcDir)) continue;
    const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.md')).sort();
    for (const file of files) {
      const skillName = file.replace(/\.md$/, '');
      exportedNames.add(skillName);
      const destDir = path.join(skillsOutDir, skillName);
      fs.mkdirSync(destDir, { recursive: true });
      const content = fs.readFileSync(path.join(srcDir, file), 'utf8');
      fs.writeFileSync(path.join(destDir, 'SKILL.md'), content, 'utf8');
      // Sync optional Tier-3 progressive-disclosure reference doc
      const refSrc = path.join(root, 'references', `${skillName}.md`);
      const refDestDir = path.join(destDir, 'references');
      if (fs.existsSync(refSrc)) {
        fs.mkdirSync(refDestDir, { recursive: true });
        fs.copyFileSync(refSrc, path.join(refDestDir, `${skillName}.md`));
      } else if (fs.existsSync(refDestDir)) {
        fs.rmSync(refDestDir, { recursive: true, force: true });
      }
      count++;
    }
  }

  // Remove stale exported skill folders if a source skill was renamed or deleted
  for (const ent of fs.readdirSync(skillsOutDir, { withFileTypes: true })) {
    if (ent.isDirectory() && !exportedNames.has(ent.name)) {
      fs.rmSync(path.join(skillsOutDir, ent.name), { recursive: true, force: true });
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const index = buildSkillsIndex(root);
  index.version = pkg.version || '4.0.0';
  fs.writeFileSync(path.join(root, 'skills-index.json'), JSON.stringify(index, null, 2) + '\n', 'utf8');
  return { count, index };
}

module.exports = { exportAllSkills };

if (require.main === module) {
  const res = exportAllSkills(ROOT);
  console.log(`Exported ${res.count} skills to skills/*/SKILL.md and updated skills-index.json`);
}
