---
name: brownfield-company-audit
description: "Full-stack company takeover audit for existing projects. Stops agents from skipping backend, frontend, DB, architecture, security, QA, or DevOps checks. Maps the repo first, dispatches isolated specialist audit lanes, ranks P0-P3 findings with file:line evidence, and converts them into executable slices."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [cto-vp-engineering, engineering-manager, company-orchestration-and-subagent-lock, fast-repo-intelligence]
---

# Brownfield Company Audit (Full-Stack Existing Repo Takeover)

When handed an existing codebase and told *"find all issues and fix/upgrade everything like a senior engineering company"*, single-agent passes routinely skip 70% of the real defects (database race conditions, missing auth checks, broken CI, dead frontend flows, missing tests). This workflow runs a disciplined **multi-role company audit** before touching production code.

## Phase 0: Fast Deterministic Mapping (Zero Guesswork)

Before dispatching any specialist lane:
1. Run `node scripts/repo-map.js` (or `graphify query` if `graphify-out/` exists).
2. Read dependency manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Dockerfile`, CI configs `.github/workflows/`).
3. Identify expected load, runtime stack, entrypoints (HTTP routes, background jobs, CLI commands, UI pages), and existing test/lint/build commands.
4. Record the baseline in `STATE.md` (`Baseline Run: what passes/fails right now`).

## Phase 1: Parallel Specialist Audit Lanes (Read-Only, Role-Locked)

Assign each lane to a separate specialist perspective (via role-locked subagents if multi-agent, or dedicated sequential passes if single-agent). Every finding MUST cite `file:line`, concrete failure input/scenario, and impact. **Zero style nitpicks or speculative guesses.**

| Audit Lane | Required Role Skill(s) | Exact Failure Classes to Inspect |
|---|---|---|
| **1. Architecture & Invariants** | `senior-architect`, `principal-staff-engineer` | Circular deps, boundary violations, leaked domain logic, single points of failure, missing error boundaries, unguarded config |
| **2. Backend & Concurrency** | `senior-backend-engineer` | Missing input validation, check-then-write races, missing idempotency keys, missing network timeouts, silent `catch`, broken callers |
| **3. Database & Data Integrity** | `senior-database-engineer`, `senior-data-engineer` | Missing FKs/constraints, N+1 queries, unindexed filters/sorts, unbounded `SELECT *`, float money, unsafe migrations, missing transactions |
| **4. Security & Privacy** | `senior-security-engineer`, `security-hardening-pass` | BOLA/IDOR (missing ownership check), SQL/XSS/command injection, weak JWT/cookies, hardcoded secrets, missing rate limits, unsafe CORS/CSP, PII in URLs/logs |
| **5. Frontend, UI/UX & Perf** | `senior-frontend-engineer`, `senior-ui-ux-designer`, `senior-performance-engineer` | Waterfall fetches, unhandled loading/error/offline/empty states, XSS sinks (`dangerouslySetInnerHTML`), missing WCAG labels/keyboard nav, layout shifts, oversized bundles |
| **6. QA & Test Reality** | `senior-qa-engineer` | Risky money/auth/write paths with zero tests, mocked-out critical bugs, flaky tests, broken test scripts |
| **7. DevOps, CI/CD & Production** | `senior-devops-sre`, `production-readiness` | Missing CI lint/test gates, root Docker containers, missing health checks, `console.log` instead of structured JSON, no rollback/backup plan |
| **8. Lean & Tech Debt** | `ponytail-lean-engineering` | Unused dead files/deps (grep-verified across whole tree), duplicated helpers to merge, speculative YAGNI wrappers |

## Phase 2: CTO & PM Triage (Ranked Remediation Plan)

Aggregate all lane findings, verify disputed lines directly in source, and rank strictly by blast radius:

- **P0 — Fix Immediately (Blockers)**: Data loss, financial corruption, auth bypass / BOLA / injection, exposed secrets, crashes on normal user flows.
- **P1 — Fix This Sprint (High Risk)**: Race conditions, broken callers, N+1 / unbounded queries at expected load, silent error catches, missing CI/build checks.
- **P2 — Should Fix (Maintainability & Guardrails)**: Missing tests on risky branches, accessibility defects, observability gaps, structural duplication.
- **P3 — Nice to Have / Parking Lot**: Dead code cleanup, small speedups, refactors → log in `FUTURE_PLAN.md` unless trivial.

Write the P0–P2 slices into `CURRENT_PLAN.md` (with `Owner Role` + `Allowed Files` + `Verify Command`) and keep `FIRST_PLAN.md` as the audit snapshot.

## Phase 3: Slice-by-Slice Execution & Verification

1. Execute **one P0/P1 slice at a time** using the assigned specialist role skill.
2. Add a failing regression test BEFORE fixing each bug (`test-driven-development`).
3. Verify each slice with `verify-before-done` + independent review (`doubt-driven-review` for P0 security/data fixes).
4. Update `STATE.md`, `DECISIONS.md`, and `MISTAKES.md` / `LESSONS_LEARNED.md` after each milestone.

## Output Format (Audit Report)

```markdown
## Repo Summary & Assumed Load
[2-3 sentences + verified stack versions + expected load]

## P0 — Must Fix Immediately
1. **[Short Title]** (`file:line`) — **Lane**: Security
   - **What it does**: ...
   - **Failure scenario**: [Concrete input/condition → bad outcome]
   - **Smallest fix**: ...
   - **If skipped**: ...

## P1 / P2 / P3 ...
## Unchecked Scope
[Explicitly list directories/services NOT read or runtime checks unable to run]
```

## Pairing

Combine with: `cto-vp-engineering`, `engineering-manager`, `company-orchestration-and-subagent-lock`, `fast-repo-intelligence`, `ponytail-lean-engineering`.
