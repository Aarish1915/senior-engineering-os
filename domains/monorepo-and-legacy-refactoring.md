---
name: monorepo-and-legacy-refactoring
description: "Safe refactoring in messy monorepos and legacy codebases: Strangler Fig incremental replacement, breaking circular dependencies, characterization tests, timezone/DST/float/encoding traps, and lockfile-safe dependency upgrades."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [principal-staff-engineer, brownfield-company-audit, ponytail-lean-engineering]
---

# Monorepo & Legacy Refactoring Mastery

The riskiest moment in software engineering is "cleaning up" working legacy code you don't fully understand. Replace big-bang rewrites with **characterization tests, Strangler Fig boundaries, and caller-verified surgical steps**.

## 1. Safe Legacy Refactoring Sequence

1. **Map & Trace Before Touching**: Run `node scripts/repo-map.js` + `node scripts/repo-audit-scanner.js` and grep EVERY caller of the target module across code, tests, cron jobs, and dynamic string imports.
2. **Write Characterization Tests First**: Before changing messy code, write tests capturing its **current real behavior** (including quirks callers depend on!). Never refactor blind without a safety net.
3. **Strangler Fig Pattern (For Big Replacements)**:
   - Place a thin routing seam / facade in front of the legacy module.
   - Implement the new slice cleanly behind the seam.
   - Run **shadow/dual comparison** or canary traffic comparing old vs new outputs before deleting legacy code.
4. **Kill Circular Dependencies**: Extract shared pure types/interfaces/constants into a leaf package (`@repo/types` or `shared/types`) so dependency flow stays strictly a DAG (Directed Acyclic Graph).

## 2. Classic Subtle Bugs Hidden in Legacy Code

| Trap | Failure Mode | Permanent Fix |
|---|---|---|
| **Server Local Time / DST** | `new Date().setHours(0,0,0,0)` breaks across UTC/Berlin/IST or DST switch days | Store UTC (`timestamptz`), compute calendar days using explicit IANA zone (`Europe/Berlin`, `Asia/Kolkata`) |
| **Float Money Math** | `0.1 + 0.2 === 0.30000000000000004` fails invoice totals | Integer minor units (`cents`/`paise`) or `Decimal`/`NUMERIC` |
| **Unicode & String Length** | `str.length` or SQL `CHAR_LENGTH` vs byte length; case folding (`İ` vs `i`) | Normalize (`NFC`) at boundaries, test emojis/RTL/non-ASCII |
| **Silent Object Mutation** | Helper mutates input arg in place, corrupting callers | Clone/return new values cleanly or freeze test inputs |
| **Dependency Upgrades** | Jumping 3 major versions at once mixes breaking changes | Upgrade one major dependency at a time, read official migration changelog, run full verification |

## 3. Monorepo Boundary Hygiene

- Enforce package import rules via lint (`eslint-plugin-boundaries` / TypeScript project references) — never import private internal files (`../../other-pkg/src/internal`) across workspace packages.
- Keep shared packages lean and stable; avoid turning `packages/common` into a giant dumping ground that forces every app to rebuild on every PR.
