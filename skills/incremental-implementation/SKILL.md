---
name: incremental-implementation
description: "Break work into independent, reversible vertical slices. Build one slice, test it, review diff, checkpoint state, and repeat so the codebase stays buildable and green at every single step."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [plan-then-build, test-driven-development, ponytail-lean-engineering, verify-before-done]
---

# Incremental Implementation (Vertical Slice Execution)

Giant multi-file rewrites fail because bugs compound across unverified layers and breaking changes hide until the end. Deliver in **small, independent, reversible vertical slices** where the repository builds and passes tests after every single slice.

## Core Execution Rules

1. **Vertical Slices Over Horizontal Layers**: Instead of writing 12 DB tables, 12 routes, and 12 UI pages before running anything, deliver one complete thin slice (`Schema + Migration + API + Test` or `Endpoint + Test + UI Wire`) and verify it end-to-end.
2. **Scope Lock Per Slice**: Touch only the 1–3 files assigned to the active slice in `CURRENT_PLAN.md`. Park unrelated cleanups in `FUTURE_PLAN.md`.
3. **Read & Grep Before Touching**: Inspect target files and all callers of any shared symbol before making the first edit.
4. **Build & Test After Every Slice**: Never start Slice `N+1` while Slice `N` leaves a broken build, type error, or failing test.
5. **Reversible Checkpoints**: Keep commits atomic (`git-workflow`) and update `STATE.md` / `CURRENT_PLAN.md` on completion so rollback to the last green slice takes one command.

## Slicing Heuristics

| Order Strategy | How to Sequence | Best Used When |
|---|---|---|
| **Risk-First** | Tackle hardest unknown / integration / concurrency piece first | New external API, auth boundary, tricky data constraint |
| **Walking Skeleton** | Simplest end-to-end path with real DB + API + UI | Greenfield app where wiring needs early validation |
| **Core-First** | Happy path + critical error boundaries → secondary filters/exports | Standard feature builds |

## Anti-Patterns to Reject

- Writing 600 lines across 10 files before running a compiler or test once.
- Commenting out failing tests or silencing type errors "temporarily" to finish faster.
- Leaving half-wired stub handlers or unvalidated inputs across module boundaries.

## Pairing
Combine with: `engineering-manager`, `plan-then-build`, `test-driven-development`, `anti-drift-and-skill-lock`.
