---
name: project-memory-architecture
description: "Persistent external disk memory architecture so long projects never lose plans, rules, goals, past decisions, or learned mistakes across sessions and models. Defines AGENTS.md, GOAL.md, FIRST_PLAN.md, CURRENT_PLAN.md, FUTURE_PLAN.md, STATE.md, DECISIONS.md, MISTAKES.md, and LESSONS_LEARNED.md."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [session-checkpointing, anti-drift-and-skill-lock, fast-repo-intelligence]
---

# Persistent Project Memory Architecture

Chat history is volatile, expensive, and decays with length ("context rot"). Production projects need **external, structured disk memory** so any model (Gemini Hydrogen, Claude, GPT, or a fresh subagent) picks up at 100% accuracy in <1,000 tokens.

## The 9-File Memory System

Keep each file **short, scannable, and strictly scoped** (no essays — dense bullet tables only):

| File | Purpose | Mutability | When Model Reads | When Model Updates |
|---|---|---|---|---|
| **`AGENTS.md`** | Master rules lock: active skills, stack commands, boundaries, non-negotiables | Slow (only when rules change) | Turn 0 + every 5 turns / post-compact | Only when adding project conventions |
| **`GOAL.md`** | Immutable North Star: problem, target users, hard non-goals, kill-gate success criteria | **Frozen** after approval (change only via explicit user override) | Turn 0 + before adding scope | Only on explicit user pivot |
| **`FIRST_PLAN.md`** | Original Phase-0 architectural blueprint & MVP scope baseline | **Read-only archive** once approved | When checking for scope creep | Never overwritten (create once at project start) |
| **`CURRENT_PLAN.md`** | Active milestone, ordered atomic slices, assigned role skill per slice, file scope locks | Live | Turn 0 + every step transition | Whenever a slice completes or re-plans |
| **`FUTURE_PLAN.md`** | Parking lot for V2 ideas, deferred optimizations, `shortcut:` tech debt, nice-to-haves | Append/triage | During planning / cleanup sprints | Whenever an out-of-scope idea is deferred |
| **`STATE.md`** | Ground truth right now: verified working features, exact test/build commands, blockers, next 3 steps | Live | Turn 0 + session resume | After every milestone or session checkpoint |
| **`DECISIONS.md`** | Append-only architectural & dependency log (`date \| decision \| reason \| revisit trigger`) | Append-only | Before changing architecture or deps | Immediately upon any pattern/dep/schema choice |
| **`MISTAKES.md`** | Append-only bug/wrong-turn postmortem (`date \| symptom \| root cause \| fix \| guard`) | Append-only | Before debugging or touching tricky areas | Immediately after any bug or failed verification |
| **`LESSONS_LEARNED.md`** | Distilled, permanent project rules promoted from repeated `MISTAKES.md` entries | Slow-evolving rules | Turn 0 + before edits in affected modules | Whenever a mistake teaches a reusable rule |

## Why Separating Plans Prevents Drift

Models break projects when everything lives in one changing `PLAN.md`:
1. **`GOAL.md`** stops the agent from solving the wrong business problem.
2. **`FIRST_PLAN.md`** gives an honest baseline — if Slice 4 tries to add microservices that weren't in `FIRST_PLAN.md`, the discrepancy is immediately visible.
3. **`CURRENT_PLAN.md`** keeps context tiny — only the active milestone slices live here.
4. **`FUTURE_PLAN.md`** gives the model a safe place to park "good ideas nobody asked for right now" instead of sneaking them into today's diff!

## The `MISTAKES.md` → `LESSONS_LEARNED.md` Feedback Loop

Never let a model make the same mistake twice across sessions:
1. Whenever verification fails, a bug happens, or a wrong turn is corrected, log a 1-line row in `MISTAKES.md`.
2. If a mistake reveals a systemic rule (e.g., *"Always pass `tenantId` in Prisma `where` clauses"* or *"Use `npx tsc --noEmit` before running Vite"*), promote it into `LESSONS_LEARNED.md` as a concrete `ALWAYS / NEVER` rule.
3. Every session reads `LESSONS_LEARNED.md` at Turn 0, turning past pain into permanent project immunity.

## Token Discipline Rules for Memory Files

- Keep `AGENTS.md`, `GOAL.md`, `STATE.md`, and `LESSONS_LEARNED.md` under **100 lines each**.
- Archive completed milestones out of `CURRENT_PLAN.md` into `STATE.md` (1-line summaries) so `CURRENT_PLAN.md` stays crisp.
- Use `templates/` (or `npx senior-skills init`) to scaffold all 9 files in seconds on any project.

## Pairing

Combine with: `strict-skill-gate`, `anti-drift-and-skill-lock`, `session-checkpointing`, `fast-repo-intelligence`.
