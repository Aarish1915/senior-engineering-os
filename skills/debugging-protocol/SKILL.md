---
name: debugging-protocol
description: "Systematic root-cause debugging: reproduce → isolate → hypothesize → test hypothesis → fix → verify → prevent. No guessing."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Debugging Protocol

Debugging is a science, not an art. Follow the method. Resist the urge to guess and change random things.

## The 7-Step Process

### 1. Reproduce
- Get the exact error message, stack trace, or observed behavior
- Reproduce it yourself with specific steps
- If you can't reproduce it, you can't fix it reliably. Get more information.

### 2. Isolate
- **Binary search**: Comment out / disable half the code. Does the bug persist? Narrow down.
- **Minimize**: Find the smallest reproduction case that exhibits the bug.
- **Isolate variables**: One change at a time. Don't confound.

### 3. Hypothesize
- Based on evidence, form 2-3 hypotheses ranked by likelihood
- Each hypothesis must be testable (falsifiable)
- "It might be X because [specific evidence suggests it]"

### 4. Test Hypothesis
- Test ONE hypothesis at a time
- If disproved, move to the next. Don't stack changes.
- If confirmed, proceed to fix

### 5. Fix Root Cause
- Fix the actual cause, not the symptom
- A symptom fix will resurface. A root cause fix is permanent.
- If the root cause is deep, consider both a quick mitigation AND a proper fix

### 6. Verify
- Original bug no longer reproduces
- Existing tests still pass (no regression)
- Write a test that catches this bug (regression test)
- Edge cases around the fix are covered

### 7. Prevent
- Write a regression test
- Add monitoring/alerting if applicable
- Document in MISTAKES.md: what happened, root cause, fix, prevention
- Consider: could static analysis catch this class of bug?

## Anti-Patterns
| ❌ Anti-Pattern | ✅ Correct |
|---|---|
| Change 5 things at once and see if it works | One change at a time |
| Guess → change → pray | Hypothesize → test → verify |
| Fix the symptom | Fix the root cause |
| "It works on my machine" | Reproduce in the exact failing environment |
| Delete the failing test | Fix the code the test found was broken |

## Integration
Pairs with: `structured-thinking`, `self-healing-loop`, `error-discipline`.
