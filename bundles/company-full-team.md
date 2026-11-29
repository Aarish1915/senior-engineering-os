# Bundle: Company Full Team (CEO → CTO → EM → Specialists)

> Use for greenfield products, complex multi-module apps, or multi-agent swarms. Composes: `core/*`, `roles/ceo-product-visionary`, `roles/cto-vp-engineering`, `roles/engineering-manager`, `roles/principal-staff-engineer`, `roles/senior-*`, `meta/company-orchestration-and-subagent-lock`, `meta/anti-drift-and-skill-lock`, `meta/project-memory-architecture`, `quality/*`.

## Turn-0 Mandatory Gate
1. Read `AGENTS.md`, `GOAL.md`, `FIRST_PLAN.md`, `CURRENT_PLAN.md`, `FUTURE_PLAN.md`, `STATE.md`, `DECISIONS.md`, `LESSONS_LEARNED.md` (initialize via `templates/` if absent).
2. Run `node scripts/repo-map.js` (or `graphify query` if present) and read exact dependency versions before guessing.
3. Surface `ASSUMPTIONS` explicitly; stop if >2 are critical.

## Executive & Engineering Pipeline
1. **CEO (`ceo-product-visionary`)**: Validate user pain, ROI, sharpest MVP wedge, and hard non-goals (`GOAL.md` + park extras in `FUTURE_PLAN.md`).
2. **CTO & Architect (`cto-vp-engineering` + `senior-architect`)**: Rank top 3 quality attributes, pick simplest modular monolith + PostgreSQL by default, log ADRs in `DECISIONS.md`, freeze baseline in `FIRST_PLAN.md`.
3. **Engineering Manager (`engineering-manager`)**: Split work into atomic 1–3 file slices in `CURRENT_PLAN.md`, each locked to an exact specialist role (`roles/senior-backend-engineer.md`, `roles/senior-frontend-engineer.md`, `roles/senior-security-engineer.md`, `roles/senior-qa-engineer.md`, `roles/senior-devops-sre.md`).
4. **Role-Locked Execution (`company-orchestration-and-subagent-lock`)**: Every spawned subagent MUST receive its Role Brief Contract + **Independent Disprove Mandate** (never blindly agree with the coordinator).
5. **Independent Verification (`verify-before-done` + `kill-gate-verification` + `doubt-driven-review`)**: Never say "done" without pasted command output; checkpoint `STATE.md` and `MISTAKES.md` / `LESSONS_LEARNED.md`.
