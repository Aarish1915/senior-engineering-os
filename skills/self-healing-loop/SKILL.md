---
name: self-healing-loop
description: "Generate → Execute → Capture Output → Pass Kill-Gates? → Fix → Retry. Never say 'done' without terminal output proof. Adapted from the Ralph Loop for any AI model."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Self-Healing Loop

The self-healing loop replaces passive code generation with an active feedback cycle. You don't guess if code works — you run it, inspect the actual output, fix what's wrong, and iterate until zero defects remain or you've hit the retry limit.

## The Cycle

```
1. Generate solution → 2. Execute in runtime → 3. Capture raw output →
4. Pass kill-gates & 0 errors? → NO → 5. Isolate root cause, patch → back to 1
                                → YES → 6. Adversarial review (5 questions) →
                                         → Flaw found → back to 5
                                         → Clean → 7. Verified deliverable ✅
```

## The 5 Mandatory Senior Reviewer Questions

Before declaring ANY solution complete:

1. **Is any claim here (%, threshold, fact) assumed rather than verified?** Trace every number to its source.
2. **Does this involve time-ordered or cached data leakage?** Check if current steps see future data or stale state.
3. **Is there a simpler version that hasn't been tried?** Eliminate unnecessary complexity.
4. **What is the boundary/edge case where this breaks?** Empty collections, partial failures, concurrency, cold starts, off-by-one.
5. **If this logic is wrong, how do we find out, and how expensive is finding out?** Build monitoring before shipping.

## Termination Contract

The loop terminates ONLY when:
- `Verified: ran successfully, output was [X]` — with actual command stdout/stderr captured
- `Verified: matches [doc URL] as of [date checked]` — for external APIs that can't be executed locally
- **Maximum 3 retry cycles** — if the loop hasn't converged after 3 fix attempts, STOP and report to the user with everything you've tried

## PROHIBITED
- Saying "This should work" or "This ought to fix it"
- Claiming tests passed without running them in this session
- Presenting speculative code as a finished product
- Deleting failing tests to make the suite pass
- Weakening assertions to avoid failures

## Integration
Pairs with: `verify-before-done` (the full verification checklist), `kill-gate-verification` (the 5 questions), `doubt-driven-review` (adversarial review step).
