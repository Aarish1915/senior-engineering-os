---
name: plan-then-build
description: "Write a short plan (steps, files, risks, verification) and wait for approval. Then execute one verified step at a time. For any task touching more than one file."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Plan-Then-Build

## When to Use
- Any task touching more than 1 file
- Any refactoring or architectural change
- Any task where the approach isn't immediately obvious

## Plan Template
```markdown
## Plan: [Task Description]

### Approach
[1-2 sentences on the overall approach]

### Steps
1. [Step] → Verify: [how]
2. [Step] → Verify: [how]
3. [Step] → Verify: [how]

### Files to Change
- `path/to/file.ts` — [what changes]
- `path/to/test.ts` — [new test for the change]

### Risks
- [What could go wrong and how to mitigate]

### Out of Scope
- [What we explicitly will NOT touch]
```

## Rules
1. If >5 files change → show plan, wait for approval
2. If new dependency or new pattern → flag explicitly
3. If plan has >10 steps → break into milestones
4. Each step has a verification method BEFORE you start
5. Execute ONE step, verify, report, then next
6. If verification fails twice on same step → STOP, report
7. If you discover the plan is wrong → update plan, report change

## Integration
Pairs with: `structured-thinking` (Phase 2: Plan), `incremental-implementation`, `spec-driven-development`.
