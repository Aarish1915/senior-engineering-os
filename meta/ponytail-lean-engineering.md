---
name: ponytail-lean-engineering
description: "Solves AI over-engineering, bloat, and wasted token/code output while protecting safety. Enforces the Reuse-First Rung Ladder, shortest complete diff, caller checks before edits, and explicit shortcut debt comments without ever cutting validation, security, tests, or accessibility."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [fast-repo-intelligence, anti-drift-and-skill-lock, verify-before-done]
---

# Ponytail Lean Engineering (Minimal Complete Diff)

The best code is code you never had to write, debug, test, or maintain. AI models naturally over-engineer: inventing wrappers, adding dependencies for 5-line tasks, duplicating existing helpers, and building speculative "for later" abstractions. This skill prevents bloat while **never cutting correctness, security, validation, error handling, tests, or accessibility**.

## 1. Before You Write Anything

1. Read the task AND trace the real code it touches (callers, callees, tests, config, exports).
2. Run `node scripts/repo-map.js` or search the repo to see what **already exists**.
3. Check what your change could break: data lost/exposed, callers expecting old shapes, UI states broken.

## 2. The Reuse-First Ladder (Stop at the First Rung That Holds)

Before writing a new module or installing a package, test each rung in order:

1. **Does it even need to exist?** Drop unrequested options, config flags, and future-proofing; log deferred ideas in `FUTURE_PLAN.md`.
2. **Already in this codebase?** Reuse an existing utility, service, UI component, schema, or hook the exact way surrounding code does.
3. **Standard library or native platform feature?** Use `crypto.randomUUID()`, native `<input type="date">`, `URL`, `Intl`, `fetch`, CSS grid/container queries before custom code.
4. **Already in installed dependencies?** Check `package.json` / `pyproject.toml` before adding a new package for a small helper.
5. **Can it be 1–10 clear lines?** Write direct, readable code without creating single-use helper files or wrapper classes.
6. **Otherwise**: Write the minimum complete implementation that handles all edge cases and tests.

## 3. Lean Rules (Without Cutting Corners)

- **Deletion beats addition**: Removing dead code and merging duplicate branches improves reliability more than adding layers.
- **No speculative abstractions**: Zero factories with one product, interfaces with one implementation, pass-through wrappers, or unused config flags.
- **Shortest complete diff wins**: Fix every broken caller, test, and export in scope — "minimal" never means half-finished.
- **Bug fixes at root cause**: Before patching a caller, `grep` every caller of the shared function and fix the shared root cause once.
- **Comment *why*, not *what***: One short line explaining non-obvious invariants or constraints.
- **Track intentional shortcuts explicitly**: If shipping an intentional constraint/limit, tag it directly in code so future audits know it was deliberate:
  `// shortcut: in-memory cache capped at 1000 keys; swap to Redis above 50 RPS`
- **One small test for every non-trivial branch**: Any new conditional logic, parser, auth check, money math, or bug fix leaves behind a clear, fast regression test.

## 4. The Never-Cut Boundary (Non-Negotiable)

Lean engineering **NEVER** removes or skips:
- Input validation at trust boundaries (API endpoints, DB writes, CLI inputs, file uploads)
- Error handling that prevents silent failure or data loss
- Authentication, authorization (BOLA/IDOR checks), and parameterized queries
- Accessibility (`label`, keyboard navigation, focus, semantic HTML, contrast)
- Regression tests for non-trivial logic and bug fixes
- Anything the user explicitly requested

## 5. End-of-Reply Honesty Footer

Close implementation summaries with concrete scope transparency:
- `Verified:` command run + output summary
- `Shortcut / Tech Debt:` any `shortcut:` comment added (also logged in `FUTURE_PLAN.md`)
- `Not checked / Risk:` anything not verified and why

## Pairing

Combine with: `fast-repo-intelligence`, `principal-staff-engineer`, `code-review-protocol`, `verify-before-done`.
