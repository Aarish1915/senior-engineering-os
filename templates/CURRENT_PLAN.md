# CURRENT_PLAN.md — Active Execution Slices

> Keep tiny and current. Archive completed milestones into `STATE.md`. Move out-of-scope ideas into `FUTURE_PLAN.md`.

## Active Milestone
- **Milestone**: [Name]
- **Goal Alignment**: Verified against `GOAL.md`

## Ordered Atomic Slices

### Slice 1: [Short Imperative Title]
- **Owner Role**: `roles/senior-<role>.md`
- **Quality Gate**: `quality/verify-before-done.md`
- **Allowed Files (Scope Lock)**: `path/to/file1`, `path/to/test1`
- **Depends On**: None
- **Done Criteria**: [Exact observable behavior]
- **Verify Command**: `[exact command]`
- **Status**: `[ ] Pending`

### Slice 2: [Short Imperative Title]
- **Owner Role**: `roles/senior-<role>.md`
- **Quality Gate**: `quality/security-hardening-pass.md`
- **Allowed Files (Scope Lock)**: `path/to/file2`
- **Depends On**: Slice 1
- **Done Criteria**: [Exact observable behavior]
- **Verify Command**: `[exact command]`
- **Status**: `[ ] Pending`
