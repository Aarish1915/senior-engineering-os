# Bundle: Full-Stack Developer

> For building complete web applications end-to-end. Composes: `core/*`, `roles/senior-backend-engineer`, `roles/senior-frontend-engineer`, `roles/senior-database-engineer`, `roles/senior-ui-ux-designer`, `domains/api-design-mastery`, `domains/application-security-bible`, `workflows/test-driven-development`, `workflows/git-workflow`, `quality/verify-before-done`.

## Core Operating Discipline
- **Honesty & Turn-0**: Verify installed versions (`package.json`), run `node scripts/repo-map.js`, surface assumptions, never claim "done" without pasted test/build output.
- **Data & API First**: PostgreSQL 3NF + DB constraints + `UUIDv7` + integer/NUMERIC money + UTC `timestamptz`. Explicit REST/OpenAPI or typed API contracts with RFC 9457 errors, cursor pagination, and `Idempotency-Key` on financial/mutating POSTs.
- **Security Everywhere**: Parameterized queries ONLY, Zod/Pydantic server validation, BOLA/IDOR ownership check on every handler (`userId === req.user.id`), httpOnly cookies, CSP/headers, sanitize WYSIWYG HTML on server.
- **Accessible, Fast UI**: Semantic HTML, WCAG 2.2 AA (labels, keyboard nav, 4.5:1 contrast), all 6 component states (populated/loading/empty/error/disabled/focus), `Promise.all` (no fetch waterfalls), TypeScript strict mode (no `any`).
- **Lean & Verified**: Reuse existing components/helpers (`ponytail-lean-engineering`), write regression tests (`test-driven-development`), and pass `verify-before-done` before concluding.
