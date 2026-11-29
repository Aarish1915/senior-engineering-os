---
name: test-driven-development
description: "Write the test first, see it fail, implement to pass, then refactor. Tests drive design and prove correctness."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Test-Driven Development

## The TDD Cycle
```
RED → GREEN → REFACTOR → (repeat)
```

1. **RED**: Write a test for the behavior you want. Run it. It MUST fail. If it passes, your test is wrong or the feature already exists.
2. **GREEN**: Write the MINIMUM code to make the test pass. No more. Resist the urge to generalize.
3. **REFACTOR**: Clean up the code (and the test) while keeping all tests green. Remove duplication, improve names, simplify.

## When to Use TDD
- Implementing business logic with clear inputs and outputs
- Fixing bugs (write a failing test that reproduces the bug FIRST)
- Building APIs (define the contract with tests)
- Algorithms and data transformations

## When TDD Is Overkill
- Exploratory prototyping (write tests after the shape is clear)
- UI layout (use visual/snapshot tests instead)
- Glue code / configuration
- One-off scripts

## Test Naming
`should [expected behavior] when [condition]`
- `should return 404 when order not found`
- `should hash password with bcrypt when creating user`
- `should reject duplicate email with 409 Conflict`

## Bug-Fix TDD
1. Write a test that reproduces the bug (RED)
2. Run it — confirm it fails in the same way as the bug
3. Fix the code (GREEN)
4. The test now serves as a regression guard forever

## Rules
- Tests test BEHAVIOR, not implementation
- Each test tests ONE thing
- Tests are independent (no shared mutable state)
- No logic in tests (no if/else, no try/catch)
- Fast: unit tests < 1ms each

## Integration
Pairs with: `senior-qa-engineer`, `debugging-protocol`, `verify-before-done`.
