# Bundle: Brownfield Audit & Existing Repo Takeover

> Use when taking over an existing codebase to find and fix ALL issues across architecture, backend, DB, frontend, UI/UX, security, QA, DevOps, performance, and bloat. Composes: `core/*`, `workflows/brownfield-company-audit`, `roles/cto-vp-engineering`, `roles/principal-staff-engineer`, `meta/fast-repo-intelligence`, `meta/ponytail-lean-engineering`, `meta/anti-drift-and-skill-lock`.

## Audit Protocol (Never Skip Lanes)
1. **Fast Map First**: Run `node scripts/repo-map.js` (or `graphify`), read manifests (`package.json`, `Dockerfile`, CI), locate entrypoints & critical flows (auth, money, writes, jobs), and record baseline test/build output in `STATE.md`.
2. **8 Mandatory Audit Lanes** (every finding requires `file:line`, concrete failure scenario, smallest fix, and blast radius):
   - **Architecture** (`senior-architect`, `principal-staff-engineer`): circular deps, boundaries, SPOFs.
   - **Backend & Concurrency** (`senior-backend-engineer`): validation, race conditions, missing idempotency/timeouts, silent catches, broken callers.
   - **Database** (`senior-database-engineer`, `senior-data-engineer`): missing FKs/indexes, N+1, float money, unsafe migrations, missing transactions.
   - **Security** (`senior-security-engineer`, `security-hardening-pass`): BOLA/IDOR ownership checks, SQLi/XSS/Mutation-XSS/SSRF, JWT/cookies, secrets, rate limits, CORS/CSP.
   - **Frontend & Perf** (`senior-frontend-engineer`, `senior-ui-ux-designer`, `senior-performance-engineer`): API waterfalls, missing empty/error/offline states, WCAG labels/keyboard, LCP/INP/CLS.
   - **QA & Tests** (`senior-qa-engineer`): risky paths lacking tests, broken assertions, flakiness.
   - **DevOps & Prod** (`senior-devops-sre`, `production-readiness`): CI gates, Docker non-root, health checks, structured logging, backups/rollback.
   - **Lean & Debt** (`ponytail-lean-engineering`): grep-verified dead code, duplicate helpers, premature YAGNI wrappers.
3. **Triage & Fix**: Rank P0 (Security/Data Loss) → P1 (Bugs/Scale) → P2 (Tests/A11y/Obs) → P3 (`FUTURE_PLAN.md`). Fix one slice at a time with regression tests first (`test-driven-development`) and `verify-before-done`.
