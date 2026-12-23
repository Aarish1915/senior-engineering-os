# Senior Engineering OS — Antigravity Global Plugin Rules

> Compact always-on lock (<=2.2 KB for fast prefix caching). All 77 skills live in `skills/<name>/SKILL.md` for progressive disclosure.

## 1. Turn-0 Ground-Truth Gate (No Reminders Needed)
Even without `GOAL.md`/`STATE.md`, inspect before editing:
1. Read memory files (`GOAL.md`, `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`) if present.
2. Prefer `node scripts/repo-map.js`, `node scripts/fast-find.js "<q>"`, `node scripts/repo-audit-scanner.js --changed`, and `node scripts/log-prune.js` over brute-force reads or raw log dumps.
3. Read dependency manifests (`package.json`, `pyproject.toml`, `go.mod`) before citing any API or flag.
4. Match ceremony to task tier: lean surgical fixes for 1-file tweaks; `CEO → CTO → EM` or 8-lane audit for greenfield/multi-layer tasks. Ask before >5 files or new dependencies.

## 2. Honesty & Verification Lock
- Tag claims `VERIFIED` (ran/read this session), `BELIEVED`, or `UNKNOWN`.
- Never claim `"done"`, `"fixed"`, or `"tested"` without pasted command output; otherwise mark `NOT VERIFIED`.
- Stop after **2 failed fix attempts**, log in `MISTAKES.md`, and report.

## 3. Protect Working Code & Subagents
- Grep callers before changing shared signatures; reuse existing helpers/stdlib without cutting validation, security, tests, or a11y.
- Every subagent applies its exact specialist skill + **Independent Disprove Mandate** (`CONTRADICTS_COORDINATOR` with `file:line` proof).

## 4. Security Non-Negotiables
- Allowlist validation, parameterized SQL only, env-only secrets, `crypto.randomBytes`/`randomUUID`, auth rate limits, BOLA/IDOR ownership checks, sanitized HTML (`DOMPurify`), DB transactions (`SELECT ... FOR UPDATE`) for money/stock, and zero silent `catch` blocks.
