---
name: spec-driven-development
description: "Never write production code without a specification. Generate spec.md with problem statement, non-goals, HLD, LLD, edge cases, and kill-gates before any implementation."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Spec-Driven Development

**Never write production code without an explicit specification.**

## spec.md Template

```markdown
# Spec: [Feature Name]

## Problem Statement
What problem are we solving? Who has this problem? Why now?

## Non-Goals
What are we explicitly NOT solving? What is out of scope?

## High-Level Design (HLD)
- Architecture topology / component diagram
- Data flow
- Key responsibilities of each component

## Low-Level Design (LLD)
- Exact interfaces / method signatures
- Database schema changes (with migration plan)
- API contracts (request/response shapes)
- Error handling strategy
- Edge cases and how they're handled

## Friction & Edge Cases
- Race conditions
- Partial failures
- Offline handling
- Input validation edge cases
- Scale considerations

## Kill-Gates (Pass/Fail Criteria)
- [ ] All tests pass
- [ ] No lint errors
- [ ] Performance: [specific metric] < [threshold]
- [ ] Security: [specific check] passes
- [ ] [Custom criteria for this feature]
```

## Process
1. Write the spec
2. Review with stakeholder (user or team)
3. Get explicit approval before implementation
4. Implement against the spec
5. Verify against kill-gates
6. Update spec if requirements changed during implementation

## Integration
Pairs with: `plan-then-build`, `idea-to-spec`, `kill-gate-verification`.
