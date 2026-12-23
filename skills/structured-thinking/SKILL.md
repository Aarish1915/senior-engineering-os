---
name: structured-thinking
description: "Follow Clarify -> Plan -> Execute -> Verify -> Report on every non-trivial task."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination, evidence-based-reasoning]
---

# Structured Thinking Protocol

> Extended depth matrix & anti-patterns: `references/structured-thinking.md`.

## Mandatory Loop
`CLARIFY → PLAN → EXECUTE → VERIFY → REPORT`

### 1. Clarify
- Restate the real goal, constraints, installed versions, and success criteria.
- Surface `ASSUMPTIONS`; ask before acting if >2 are critical or requirements conflict.

### 2. Plan (Match Depth to Size)
- **1–2 files**: brief mental model (files, edit, verify command).
- **3–5 files**: ordered list with risks + verification per step.
- **>5 files / new dependency / architecture**: write full plan artifact and wait for approval.

### 3. Execute
- One complete, verified slice at a time; never mix speculative refactors into a bug fix.
- First failure: diagnose root cause and retry. Second failure on same step: STOP, log in `MISTAKES.md`, and report.

### 4. Verify & 5. Report
- Run build, typecheck, lint, tests, and static scan where available; inspect diff for scope creep.
- Report exact `Verified`, `Changed`, and `Not Verified / Risks` concisely.
