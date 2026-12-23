# Changelog

All notable changes to **Senior Engineering OS (`senior-engineering-os`)** are documented in this file following [Semantic Versioning](https://semver.org/).

## [5.0.0] - 2026-12-23
### Changed & Added
- **Progressive-Disclosure Tier-2/Tier-3 Compression**: Compressed all 77 frontmatter descriptions (`4,250 → 1,684` tokens, **−60.4%**, `0 > 180` chars) and split the top-12 heaviest skills (`30,902 → 14,134` tokens, **−54.3%**) cleanly into lean checklists + verbatim `references/<name>.md` synced via `scripts/build-adapters.js`. Total corpus: `83,961 → 55,875` tokens (**−33.5%**) with zero knowledge lost.
- **Precision Auto-Router v2 (`scripts/skill-router.js`)**: Strips slash commands, adds `CONCEPTUAL_QA`, `ANALYTICS`, and `META_RESEARCH` negative-intent gates + `performance` domain; lifted 24-probe benchmark from **18/24 (75%, FP=4, 92 tok)** to **24/24 (100%, FP=0, 52 tok)**.
- **Prefix-Cache-Safe Fast Hooks + Syntax Gate (`hooks/`)**: Raised default `SENIOR_REANCHOR_TURNS` from `5 → 15`, eliminated duplicate `lastRouteKey` re-emission, ignored out-of-workspace & brain scratch paths in `PostToolUse`/`Stop`, added zero-token JSON/JS syntax checking in `PostToolUse`, and shared one `gitSnapshot` across `SessionStart` (`446 → 331` tokens, 30-turn sim `4,718 → 1,923` tokens, **−59.2%**; `PreSub` `250 → 128` tokens).
- **Zero-LLM Context Tools**: Added `scripts/fast-find.js` (`recall@5 = 100%`, `<=190 tok`), `scripts/log-prune.js` (**98.3% compression** + secret/PII redaction), `repo-map.js v3` (direct `.git/HEAD` + import-hub ranking), `repo-audit-scanner.js --changed` (+ `LOCALSTORAGE_TOKEN`, `DOCKER_LATEST_TAG`), `doctor --tokens`, and `scripts/bench.js` (`evals/results/{baseline-v4,after-v5}.json`).
- **Polyglot Eval Fixtures & Visual Fix**: Added `evals/fixtures/polyglot-api/` (`app.py`, `server.go`, `page.tsx`, `Dockerfile`; `JS 7/7 + Polyglot 9/9` traps caught) and fixed `docs/assets/demo.svg` right-edge clipping + corner pixels.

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
