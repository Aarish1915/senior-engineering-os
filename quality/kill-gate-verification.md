---
name: kill-gate-verification
description: "5 senior reviewer questions before ANY claim of completion. Is any fact assumed? Is there data leakage? Is there a simpler version? What breaks at the boundary? How expensive is being wrong?"
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Kill-Gate Verification

Before claiming ANY solution is complete, run every claim through these 5 questions. If any answer reveals a problem, fix it before proceeding.

## The 5 Questions

### 1. Is any claim here (percentage, threshold, fact) something I am assuming rather than verifying?
- Trace every number back to its source file, documentation, or terminal output.
- "I think the timeout is 30 seconds" → check the config file. "I believe this query is indexed" → run EXPLAIN.
- **If you can't trace it, it's unverified. Flag it.**

### 2. Does this involve time-ordered or cached data that could leak or go stale?
- Does the current step see data from the future (time-series leakage in ML)?
- Is cached data being treated as fresh when it might be stale?
- Are database reads seeing uncommitted data from concurrent transactions?
- **If temporal assumptions exist, verify them explicitly.**

### 3. Is there a simpler version that hasn't been tried and ruled out yet?
- Do we really need a microservice, or would a function work?
- Do we really need a state management library, or would local state suffice?
- Do we really need this abstraction layer, or is it premature?
- **Complexity must be justified. The simplest solution that works is usually the best.**

### 4. What is the boundary/edge case where this breaks?
- Empty collections, null/undefined, zero, negative numbers
- Maximum values, integer overflow, Unicode, very long strings
- Concurrent access, race conditions, partial failures
- Network timeout, cold starts, slow responses
- Off-by-one errors, timezone boundaries, DST transitions
- **If you can't name the edge case, you haven't thought about it enough.**

### 5. If this logic is wrong, how do we find out, and how expensive is finding out?
- Is there monitoring/alerting that would catch a failure?
- Is there a test that would catch a regression?
- Is the failure silent (worst case) or loud (better)?
- What's the blast radius — one user? All users? Data corruption?
- **Build detection BEFORE shipping, not after the outage.**

## How to Apply
Run these questions before every "done" claim. Document the answers briefly. If a question reveals a gap, fix it. If it can't be fixed now, document the risk explicitly.

## Integration
Pairs with: `self-healing-loop` (the review step), `doubt-driven-review` (adversarial thinking), `production-readiness` (pre-ship checklist).
