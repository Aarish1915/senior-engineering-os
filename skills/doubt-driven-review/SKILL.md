---
name: doubt-driven-review
description: "Every non-trivial decision gets adversarial review. Extract the claim, review with fresh eyes biased to DISPROVE, reconcile findings. Catch mistakes before they ship."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Doubt-Driven Review

A confident answer is not a correct one. Long sessions accumulate context that quietly turns assumptions into "facts." Doubt-driven review is the discipline of examining non-trivial decisions adversarially before they stand.

## When to Apply

A decision is non-trivial when at least one is true:
- It introduces or modifies branching logic
- It crosses a module or service boundary
- It asserts a property the type system cannot verify (thread safety, idempotence, ordering)
- Its correctness depends on context the future reader cannot see
- Its blast radius is irreversible (production deploy, data migration, public API change)

**When NOT to apply**: mechanical operations, formatting, file moves, one-line changes with obvious correctness, pure tooling operations, when the user asks for speed.

## The 5-Step Process

### Step 1: CLAIM
Write the claim you're making and why it matters. Be specific. "This is correct" is not a claim. "This query returns the 10 most recent orders per user, sorted by date, with no N+1" is a claim.

### Step 2: EXTRACT
Isolate the artifact (code, config, decision) and the contract it must satisfy. Strip away your reasoning and context — the reviewer should judge the artifact cold.

### Step 3: DOUBT
Review the artifact with the goal of DISPROVING the claim. Ask:
- What assumptions does this depend on?
- What inputs would break this?
- What if the dependencies behave differently than expected?
- What if two things happen at the same time?
- What error paths are unhandled?

### Step 4: RECONCILE
For each finding, classify it:
- **Critical**: The claim is wrong or incomplete. Must fix.
- **Justified concern**: Valid worry, but the artifact handles it (show evidence).
- **Non-issue**: Concern doesn't apply (explain why).

### Step 5: STOP
Stop when: all findings are classified, critical issues are fixed, or 3 doubt cycles have passed. Report what was found and what was fixed.

## Integration
Pairs with: `self-healing-loop` (adversarial review step), `kill-gate-verification` (the 5 questions), `evidence-based-reasoning` (evidence for reconciliation).
