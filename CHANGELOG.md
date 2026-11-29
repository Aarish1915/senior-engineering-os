# Changelog

All notable changes to **Senior Engineering OS (`senior-engineering-os`)** are documented in this file following [Semantic Versioning](https://semver.org/).

## [4.0.0] - 2026-11-29
### Added
- **Zero-LLM 5-Tier Auto-Router (`scripts/skill-router.js` / `senior-skills route`)**: Automatically routes prompts across `TRIVIAL`, `SIMPLE`, `TARGETED`, `FULL_STACK`, `COMPANY`, `INCIDENT`, and `BROWNFIELD_AUDIT` without requiring manual *"use skill"* reminders, and injects matched role skills into every spawned subagent (`invoke_subagent` / `SubagentStart`).
- **Graduated Mechanical Ledger Gates (`hooks/ledger.js`, `hooks/claude-gate.js`, `hooks/agy-hook.js`)**: `PreToolUse` blocks `.env` / hardcoded-secret writes and unread `>40`-line full-file overwrites (`SENIOR_STRICT_GATES=all` opts into strict read-before-any-edit), `PostToolUse` tracks reads/edits/verifications, and `Stop` triggers a single-shot verification check when code changed and runnable tests exist.
- **Diff-First Cached Mapper (`repo-map.js v2`) & Polyglot Scanner (`repo-audit-scanner.js v2`)**: Auto-detects stack and verify command, ranks `git status` dirty directories first, caches by `HEAD + dirty hash` in `os.tmpdir()`, adds Python (`shell=True`, `pickle.loads`, `yaml.load`, SQL f-string), Go (`fmt.Sprintf` SQL, `ListenAndServe`), `NEXT_PUBLIC_` secret, and `chmod 777` checks, plus `>5`-file scope-drift warnings in `memory-sync.js`.
- **One-Time Global Installers & Safe Conflict Archiver**: Added `claude-global`, `gemini-global`, `global`, `git-global`, `hook-install` / `pre-commit`, `.bak` config backups, and `doctor --archive-conflicts`.
- **New Workflows & A/B Delta Grading**: Added `workflows/incident-response.md`, `workflows/browser-verification.md` (77 total skills), and `evals/grade.mjs --compare <baseline> <skilled>`.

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
