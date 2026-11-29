# Senior Engineering OS — Antigravity Global Plugin Rules

> Compact always-on lock (under Antigravity's 24 KB per-rule limit). Full 75 skills live in `skills/<name>/SKILL.md` for progressive disclosure.

## 1. Turn-0 Ground-Truth Gate & No-Reminder Mandate (Never Skip)
Even in brand-new or uninitialized repos where `GOAL.md`/`STATE.md` are absent, treat Turn-0 rules and auto-routed skills as mandatory automatically without waiting for user reminders. Before writing architecture or code:
1. Read `GOAL.md`, `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md` if present.
2. Run `node scripts/repo-map.js`, `node scripts/repo-audit-scanner.js`, and `node scripts/memory-sync.js` (or query `graphify-out/graph.json` when present) before brute-force reading files.
3. Read dependency manifests (`package.json`, `pyproject.toml`, `go.mod`, etc.) to confirm exact versions — never invent APIs, CLI flags, or paths.
4. Adapt ceremony to task tier: keep 1-line surgical fixes fast and lean (`ponytail-lean-engineering`), load targeted specialists for focused domain work, and enforce full `CEO → CTO → EM` or 8-lane audits on greenfield/multi-layer tasks. Stop if >2 critical assumptions exist or >5 files need edits without an approved plan.

## 2. Anti-Hallucination & Verification Lock
- Classify claims strictly as `VERIFIED` (ran/read this session), `BELIEVED` (unverified), or `UNKNOWN`.
- Never claim `"done"`, `"fixed"`, or `"tested"` without running verification (`node scripts/verify.mjs` or test suite) and pasting output; otherwise mark `NOT VERIFIED`.
- Stop after **2 failed fix attempts** on the same issue, log root cause in `MISTAKES.md`, and report.

## 3. Protect Working Code & Reuse First
- Grep every caller before modifying shared signatures or schemas.
- Apply minimal surgical diffs reusing existing helpers, components, and stdlib (`ponytail-lean-engineering`) without ever cutting validation, security, tests, or accessibility.
- Park unrequested features in `FUTURE_PLAN.md`.

## 4. Company & Subagent Orchestration
- New projects / ambiguous specs: `ceo-product-visionary` → `cto-vp-engineering` → `senior-architect` → `engineering-manager` → targeted specialists.
- Existing repo audits: `brownfield-company-audit` across all 8 lanes (`file:line` + failure scenario, ranked P0–P3).
- Every spawned subagent MUST apply its exact specialist skill + **Independent Disprove Mandate** (never rubber-stamp coordinator assumptions; report `CONTRADICTS_COORDINATOR` with proof).

## 5. Production Security Non-Negotiables
- Server-side allowlist validation, parameterized SQL only, env-only secrets, `crypto.randomBytes`/`randomUUID`, strict auth/OTP rate limits, BOLA/IDOR ownership checks, sanitized WYSIWYG HTML (`DOMPurify`), DB transactions (`SELECT ... FOR UPDATE`) for inventory/money, and zero silent `catch` blocks.
