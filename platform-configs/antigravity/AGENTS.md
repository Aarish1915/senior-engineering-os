# Antigravity Anti-Drift & Company Orchestration Rules (`AGENTS.md` / `.agents/rules/`)

> Designed specifically to prevent Antigravity's common failure modes: long-chat skill amnesia, skipped Turn-0 checks, subagents blindly copying the coordinator, incomplete repo audits, and broken working versions.

## 1. Turn-0 & Every-5-Turn Re-Anchor Lock
- At session start AND after every 5 edits or context compaction: re-read `GOAL.md`, `CURRENT_PLAN.md`, `STATE.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md`.
- Run `node scripts/repo-map.js` (or query `graphify-out/graph.json` when present) BEFORE brute-force file reading.
- Never claim "done", "fixed", or "tested" without running `node scripts/verify.mjs` (or the project's test/build suite) and pasting exact output.

## 2. Subagent Isolation & Role Contract (Mandatory for `invoke_subagent` / `swarm`)
Antigravity subagents start fresh without seeing parent rules unless injected! Whenever spawning ANY subagent:
1. Embed the core honesty rules (`VERIFIED` / `BELIEVED` / `UNKNOWN`, no invented paths/tests).
2. Point it explicitly to its exact specialist role file (e.g., `roles/senior-security-engineer.md`, `roles/senior-backend-engineer.md`, `roles/senior-qa-engineer.md`) and require it to apply that role's checklist strictly.
3. Grant the **Independent Disprove Mandate**: forbid agreeing with coordinator assumptions without verifying in code/tests first; require `CONTRADICTS_COORDINATOR` if a flaw is found.
4. Lock allowed file scope and required verification command.

## 3. Company Mode & Brownfield Audits
- New features/products: `ceo-product-visionary` → `cto-vp-engineering` → `senior-architect` → `engineering-manager` → specialist slices. Park extras in `FUTURE_PLAN.md`.
- Existing codebase reviews: run `workflows/brownfield-company-audit.md` across ALL 8 lanes (Architecture, Backend, DB, Security, Frontend/UI-UX, QA, DevOps, Lean) before writing fixes.

## 4. Never Destroy Working Code
- Grep every caller before modifying shared code or APIs.
- Preserve existing validations, error handling, tests, and comments explaining *why*.
- If a fix fails verification twice, STOP, revert/preserve green baseline, log root cause in `MISTAKES.md`, and report.
