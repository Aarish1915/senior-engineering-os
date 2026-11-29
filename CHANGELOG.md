# Changelog

All notable changes to **Senior Engineering OS (`senior-engineering-os`)** are documented in this file following [Semantic Versioning](https://semver.org/).

## [3.1.0] - 2026-11-29
### Added
- Standard `skills/<name>/SKILL.md` multi-ecosystem export generated via `scripts/build-adapters.js` for `npx skills add`, Antigravity, Gemini CLI, Claude Code, and Codex.
- Native Antigravity runtime hooks (`hooks/agy-hook.js` + `hooks.json`) supporting `SessionStart`, 5-turn `PreInvocation` anti-drift re-anchoring, and `PreToolUse` (`invoke_subagent`) prompt injection.
- Root plugin manifests: `plugin.json`, `gemini-extension.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`.
- `install --platform antigravity-global` adapter for installing the full plugin cleanly into `~/.gemini/config/plugins/senior-engineering-os/`.
- New workflows: `workflows/ci-cd-pipeline.md`, `workflows/deprecation-and-cleanup.md`, plus upgraded `workflows/git-workflow.md` (`git worktree`, `git bisect`, `--force-with-lease`, secret-leak protocol).
- GitHub release hygiene: `.gitattributes`, `.github/workflows/verify.yml`, `SECURITY.md`, and `CHANGELOG.md`.

## [3.0.0] - 2026-11-29
### Added
- Modular `scripts/platform-installer.js` wiring `.claude/settings.json` hooks safely without clobbering existing config.
- Per-repo + per-session turn-state isolation in `hooks/hook-common.js`.
- Upgraded `scripts/repo-map.js` with CommonJS, class, HTTP route, and SQL/Prisma table extraction.
- Zero-LLM static pre-scanner (`scripts/repo-audit-scanner.js` / `senior-skills scan`) and git memory sync (`scripts/memory-sync.js` / `senior-skills sync`).
- 8 new domain & role guides (`senior-platform-engineer`, compliance/privacy/licensing, testing/QA mastery, observability/SRE bible, integrations/webhooks, monorepo/legacy refactoring, i18n/l10n, MLOps/LLMOps) + `skills-index.json`.
- Empirical A/B evaluation suite (`evals/fixtures/broken-shop-api/`, `evals/prompts.md`, `evals/grade.mjs`).

## [2.0.0] - 2026-11-29
### Added
- C-suite & executive company roles (`ceo-product-visionary`, `cto-vp-engineering`, `engineering-manager`, `principal-staff-engineer`, `senior-data-engineer`).
- Turn-0 `strict-skill-gate`, `anti-drift-and-skill-lock`, `company-orchestration-and-subagent-lock`, `fast-repo-intelligence`, `project-memory-architecture`, `ponytail-lean-engineering`, `brownfield-company-audit`.
- 9 persistent memory templates, 11 curated bundles, 9 platform configs, zero-dependency CLI (`bin/cli.js`), and `scripts/verify.mjs`.
