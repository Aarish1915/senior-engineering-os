---
name: idea-to-spec
description: "Transform a vague idea into a sharp, battle-tested specification through one-question-at-a-time interviewing, divergent option generation, stress-testing, ruthless scope cutting, and GOAL.md / spec.md documentation."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [ceo-product-visionary, spec-driven-development, anti-hallucination]
---

# Idea to Spec (Interactive Discovery & Stress-Testing)

Never turn a vague two-line idea into 2,000 lines of guessed architecture. Extract what the user **actually needs**, challenge weak assumptions, park non-essentials into `FUTURE_PLAN.md`, and converge on a razor-sharp specification before coding.

## The 5-Stage Refinement Loop

### 1. Interview (One Focused Question at a Time)
Uncover the real job-to-be-done instead of accepting surface feature requests:
- **Who** is the primary user, and what exact task are they failing to complete today?
- **What** happens if they do nothing or keep using spreadsheets/manual work? (Measures real pain.)
- **What** is the ONE workflow that makes version 1 undeniably valuable?
- **What** are hard constraints (budget, offline support, compliance/PII, timeline, hosting)?

### 2. Diverge (Generate 2–3 Distinct Options)
Never anchor on the first idea:
- Option A: Zero-code / existing SaaS / simplest possible wedge
- Option B: Lean custom MVP (single modular monolith + relational DB)
- Option C: Ambitious full system (only if constraints genuinely demand it)

### 3. Stress-Test Before Committing
Attack each option explicitly:
- Where does this fail at expected peak load or with messy real-world input?
- What is the security, privacy, or financial blast radius if a bug ships?
- Which third-party dependency or manual operational step becomes a hidden bottleneck?

### 4. Converge & Cut Scope (`GOAL.md` + `FUTURE_PLAN.md`)
- Lock the sharp MVP wedge and **Non-Goals** inside `GOAL.md`.
- Move every "nice to have" or V2 capability directly into `FUTURE_PLAN.md` so nothing is forgotten AND nothing bloats V1.

### 5. Document Executable Spec (`spec-driven-development`)
Produce `FIRST_PLAN.md` + `spec.md` with explicit interfaces, schema boundaries, edge cases, and pass/fail Kill-Gates.

## Stopping Rule
Stop refining when requirements reach ~95% clarity on user, core flow, data boundaries, non-goals, and verification metrics — then request explicit approval before building.

## Pairing
Combine with: `ceo-product-visionary`, `senior-product-manager`, `spec-driven-development`, `project-memory-architecture`.
