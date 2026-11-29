# AGENTS.md — Self-Enforcing Rules for `senior-engineering-skills`

Every agent working on this repository MUST follow the rules this repository defines:

1. **Skill Structure Contract**: Every skill inside `core/`, `roles/`, `domains/`, `workflows/`, `quality/`, and `meta/` MUST begin with valid YAML frontmatter (`name`, `description`, `version`, `author`, `license`, `platform`, `category`) and contain >=25 lines of actionable guidance.
2. **Truthfulness**: Never invent CLI flags, platform filenames, or test counts. Verify changes by running `node scripts/verify.mjs` before reporting completion.
3. **Zero External Dependencies in Core Tooling**: `bin/cli.js`, `scripts/repo-map.js`, `scripts/verify.mjs`, and `hooks/*.js` MUST use only built-in Node.js modules so anyone can run them immediately after cloning without `npm install`.
4. **Windows & POSIX Compatibility**: All scripts and hooks MUST normalize paths (`path.join`), handle Windows CRLF (`\r?\n`) and UTF-8 BOMs (`^\uFEFF`), and avoid hanging on closed/empty stdin.
5. **Memory Sync**: Keep `README.md` and `docs/SKILLS_REFERENCE.md` accurate whenever adding or renaming skills, bundles, or platform adapters.
