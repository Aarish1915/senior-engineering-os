# AGENTS.md — Unbreakable Engineering Skill Lock

> Read this at **Turn 0**, every **5 turns**, after any **context compaction**, and inside **every spawned subagent**.

## 1. Mandatory Turn-0 Gate (Never Skip)
Before editing or proposing architecture:
1. Read `GOAL.md`, `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md`.
2. Run `node scripts/repo-map.js`, `node scripts/repo-audit-scanner.js`, and `node scripts/memory-sync.js` (or `graphify query` if `graphify-out/` exists) — **fast zero-token visibility before reading raw files**.
3. Read dependency manifests (`package.json`, `pyproject.toml`, `go.mod`, etc.) — **never guess library versions or paths**.
4. Surface explicit `ASSUMPTIONS` and stop if >2 are critical or if >5 files will change without an approved plan.

## 2. Core Non-Negotiables
- **Anti-Hallucination**: Three states only — `VERIFIED` (ran/read it), `BELIEVED` (unverified knowledge), `UNKNOWN`. Never say "done", "fixed", or "tested" without pasting exact command output. Otherwise write `NOT VERIFIED`.
- **Protect Working Code**: Never rewrite whole working files from memory. Grep all callers before changing signatures, keep existing edge-case validations, and run regressions before & after.
- **Reuse First**: Use existing repo utilities/components/stdlib before creating new abstractions (`FUTURE_PLAN.md` holds unrequested ideas).
- **No Silent Errors**: Validate input at every boundary, parameterized SQL only, secrets from env only, structured errors everywhere.
- **2-Failure Stop**: If a fix fails verification twice, STOP, log in `MISTAKES.md`, and report.

## 3. Company Role & Subagent Lock
- Single-role tasks adopt the matching specialist (`roles/senior-<role>.md`).
- Multi-domain or new-product tasks follow `CEO → CTO → PM/Architect → Engineering Manager → Specialists`.
- Existing repo audits follow `workflows/brownfield-company-audit.md` across all lanes.
- **Every subagent** MUST receive its Role Brief Contract (`assigned role skill`, `file scope`, `independent disprove mandate`, `verify command`) — never rubber-stamp the coordinator.

## 4. End-of-Turn & Session Memory Update
- Log architecture/dependency choices in `DECISIONS.md`.
- Log bugs/wrong turns in `MISTAKES.md` and promote systemic rules to `LESSONS_LEARNED.md`.
- Update `STATE.md` and `CURRENT_PLAN.md` at every milestone, and run `node scripts/memory-sync.js --write` after green verification.
- Always close with: `Verified: <cmd + result>` | `Not Verified / Risks: <gaps>`.
