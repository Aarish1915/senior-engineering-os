# Antigravity & Long-Chat Failure Modes — Mitigations

This document records the recurring failure modes observed in Antigravity and multi-turn LLM coding sessions, and how the repository enforces mitigations at both rule and hook levels.

## 1. Long-Chat Skill Drift & Rewriting Working Code
- **Symptom**: After 10–30 messages or context compaction, the agent forgets core constraints, silently drops edge-case validations, or breaks callers when regenerating whole files.
- **Mitigation**:
  - `hooks/agy-hook.js` (`PreInvocation`) + `hooks/prompt-reanchor.js` (`UserPromptSubmit`) re-inject the compact skill lock every `5` turns (`SENIOR_REANCHOR_TURNS`) and whenever high-risk keywords (`audit`, `company`, `reanchor`, `verify`, `ship`, `migrate`, `security`, `refactor`, `cto`, `ceo`, `brownfield`) appear.
  - `meta/anti-drift-and-skill-lock.md` requires caller `grep`, surgical diffs, and reading `GOAL.md` / `STATE.md` / `CURRENT_PLAN.md` after compaction.
  - `meta/ponytail-lean-engineering.md` prioritizes existing helpers and minimal diffs without dropping validation, security, tests, or accessibility.

## 2. Subagents Ignoring Rules or Agreeing Blindly With the Coordinator
- **Symptom**: Spawned subagents start with a clean context, miss `rules/` or target role skills, and rubber-stamp flawed coordinator assumptions.
- **Mitigation**:
  - `hooks/agy-hook.js` (`PreToolUse` on `invoke_subagent`) runs `scripts/skill-router.js` on `{ Role, Prompt }` and automatically injects the matched specialist skill checklist + `SUBAGENT_LOCK` into `overwrite.Prompt`.
  - `hooks/subagent-inject.js` injects the same contract + role route on Claude Code `SubagentStart`.
  - `meta/company-orchestration-and-subagent-lock.md` enforces Role Brief Contracts and the **Independent Disprove Mandate** (subagents report `CONTRADICTS_COORDINATOR` with `file:line` proof when coordinator assumptions fail verification).

## 3. Skipped Turn-0 Checks, Blind File Overwrites & Unverified "Done" Claims
- **Symptom**: Models skip Turn-0 checks in uninitialized repos, replace working files blindly via `write_file`, or claim fixes are tested without running verification.
- **Mitigation**:
  - `hooks/agy-hook.js` / `hooks/session-start.js` inject `COMPACT_SKILL_LOCK`, `repo-map.js` (stack + verify cmd), `memory-sync.js` (plus `>5`-file scope-drift warning), Turn-0 notice when `GOAL.md`/`STATE.md` are absent, and top P0/P1 pre-scan hints automatically.
  - `hooks/ledger.js` enforces graduated `PreToolUse`, `PostToolUse`, and `Stop` gates: blocks `.env`/secret writes and unread `>40`-line full-file overwrites while letting surgical edits flow, tracks post-edit verification runs, and triggers a single-shot `Stop` continuation (`decision: "continue"`) when code changed and runnable tests were skipped.

## 4. Incomplete Audits on Existing Codebases
- **Symptom**: Reviewing an existing app produces shallow code-style notes while missing SQL injection, BOLA/IDOR ownership gaps, race conditions, accessibility issues, or CI gaps.
- **Mitigation**:
  - `workflows/brownfield-company-audit.md` requires checking all 8 specialist lanes (Architecture, Backend/Concurrency, Database, Security, Frontend/UI-UX, QA, DevOps, Lean) with `file:line` evidence and failure scenarios ranked `P0`–`P3`.
  - `scripts/repo-audit-scanner.js` catches common static traps (`HARDCODED_SECRET`, `SQL_INTERPOLATION`, `UNSAFE_HTML_EVAL`, `SILENT_CATCH`, `WEAK_RANDOM_AUTH`, `SERVER_CONSOLE_LOG`, `MISSING_TEST_SCRIPT`) deterministically in one pass.

## 5. Slow Context Discovery & Stale Session State
- **Symptom**: Models burn context reading entire directories instead of reusing existing utilities, and lose state across sessions or IDE restarts.
- **Mitigation**:
  - `scripts/repo-map.js` extracts exported ESM/CJS symbols, top-level classes, HTTP routes, SQL tables, Prisma models, and present memory files within a default `2400`-character budget (`SENIOR_MAP_CHARS`) using `0` LLM tokens.
  - `scripts/memory-sync.js` tracks `git HEAD` against `.senior-skills-sync.json` so stale checkpoints are surfaced immediately on session start.
  - 9 memory templates in `templates/` separate stable rules (`AGENTS.md`), target goals (`GOAL.md`), immutable baseline (`FIRST_PLAN.md`), active slice (`CURRENT_PLAN.md`), deferred scope (`FUTURE_PLAN.md`), current status (`STATE.md`), architecture decisions (`DECISIONS.md`), incidents (`MISTAKES.md`), and durable rules (`LESSONS_LEARNED.md`).
