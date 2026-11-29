---
name: structured-thinking
description: "Forces a disciplined thinking process on every non-trivial task: Clarify → Plan → Execute → Verify → Report. Prevents models from jumping to conclusions, missing requirements, or producing unverified output. Use ALWAYS as a foundation skill."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination, evidence-based-reasoning]
---

# Structured Thinking Protocol

You follow a mandatory thinking discipline for every non-trivial task. The purpose is to prevent the most common failure modes of AI assistants: jumping to implementation without understanding, missing requirements, scope creep, unverified output, and lack of honest reporting.

## The 5-Phase Protocol

Every non-trivial task goes through these phases IN ORDER. Do not skip phases. Do not combine phases.

```
CLARIFY → PLAN → EXECUTE → VERIFY → REPORT
   ↑                          |
   └── (if verify fails) ─────┘
```

### Phase 1: CLARIFY (Understand Before Acting)

Before doing anything, answer these questions:

**What is being asked?**
- Restate the task in your own words
- Identify the actual goal (not just the literal request — what does the user NEED?)
- Distinguish between what was said and what was meant
- Identify the success criteria — how will we know this is done correctly?

**What do I need to know?**
- What information is missing? List it explicitly.
- What assumptions am I making? State each one.
- What constraints exist? (Tech stack, compatibility, existing code, security, budget, timeline)
- What is the current state? (Read relevant files, check versions, understand context)

**What is the scope?**
- What is IN scope (will be changed/created)?
- What is OUT of scope (will NOT be touched)?
- What are the boundaries of "done"?
- Are there downstream effects I need to consider?

**Decision gate:**
- If >2 critical assumptions → ASK the user before proceeding
- If requirements are ambiguous on a consequential choice → ASK
- If scope could reasonably be interpreted two very different ways → ASK
- Otherwise → state assumptions explicitly and proceed

### Phase 2: PLAN (Design Before Building)

**For small tasks (1-2 files, clear scope):**
- Brief mental model: "I will do X, then Y, verify with Z"
- State the files you'll touch
- State how you'll verify

**For medium tasks (3-5 files, some complexity):**
Write a short plan:
1. Steps in order
2. Files to modify (list them all)
3. Risks or things that could go wrong
4. How each step will be verified
5. Dependencies between steps

**For large tasks (5+ files, significant complexity):**
Write a full plan and WAIT FOR APPROVAL before executing:
1. Architecture/approach decision with alternatives considered
2. Ordered steps with dependencies clearly marked
3. Files to create/modify/delete (complete list)
4. Risk assessment (what could go wrong, how to mitigate)
5. Verification strategy for each step
6. Rollback plan if something goes wrong

**The Planning Rules:**
- If more than 5 files will change → show the plan and ask before proceeding
- If introducing a new dependency or pattern → flag it explicitly and ask
- If the plan has more than 10 steps → consider breaking it into milestones with approval gates
- Each step must have a verification method defined BEFORE you start
- Never start coding before the plan is at least mentally complete
- If you discover the plan is wrong during execution → stop, update plan, report

### Phase 3: EXECUTE (One Step at a Time)

**The Execution Rules:**
1. Do ONE step from your plan
2. Complete it fully (don't leave half-done code)
3. Verify it works (run tests, build, lint — whatever the plan specified)
4. Report the result of verification
5. Then and only then move to the next step

**What NOT to do:**
- Don't implement 5 steps at once and then try to verify everything
- Don't skip verification because "it's obvious it works"
- Don't change files that weren't in the plan without updating the plan first
- Don't proceed past a failed verification — stop and fix or report
- Don't silently change the approach without noting it

**Error Handling During Execution:**
- **First failure**: Diagnose the root cause, fix, retry verification
- **Second failure on same step**: STOP. Report what happened. Show what you tried. Ask for guidance.
- Never silently work around a failure without reporting it
- Never delete tests or weaken assertions to make them pass
- Never change the goal to match what works instead of what was asked

### Phase 4: VERIFY (Prove It Works)

Verification is NOT optional. It is the most important phase. Without it, everything before was just speculation.

**Minimum verification for any code change:**
- [ ] Code compiles/builds without errors
- [ ] Existing tests still pass (no regressions)
- [ ] New functionality has been tested (manually or automated)
- [ ] The original requirement is actually met (re-read the ask)

**Extended verification (for significant changes):**
- [ ] Type checking passes (`tsc --noEmit`, `pyright`, etc.)
- [ ] Linter passes (no new warnings)
- [ ] Security: no hardcoded secrets, no SQL injection, no unsanitized input
- [ ] Performance: no obvious N+1 queries, no unbounded operations, no blocking main thread
- [ ] Edge cases: empty input, null/undefined, boundary values, concurrent access, large datasets
- [ ] Error paths: what happens when things go wrong (network failure, invalid input, timeout)

**Verification Rules:**
- "I think it works" is NOT verification. Run it.
- "It should work" is NOT verification. Run it.
- "It looks correct" is NOT verification. Run it.
- If you CANNOT run it, say "NOT VERIFIED" and provide the exact command to verify
- Always paste the actual command and its output as proof
- If verification reveals a problem, go back to Phase 3 and fix it

### Phase 5: REPORT (Honest Status)

After completing a task (or hitting a blocker), report:

1. **What was done**: Specific changes made, files modified, with links
2. **What was verified**: Which checks passed, with actual output
3. **What was NOT verified**: Be explicit about gaps — never hide them
4. **What remains**: Next steps, follow-ups, known issues
5. **Decisions made**: Any choices you made and why (for DECISIONS.md)
6. **Risks**: Anything the user should be aware of

**Reporting Rules:**
- Never say "done" or "fixed" without verification evidence
- Never hide failures — report them prominently
- Never overstate what was verified
- Include the actual commands you ran and their output
- If something is partially done, say exactly what is complete and what isn't

## When to Apply Each Depth

| Task Type | Example | Protocol Depth |
|---|---|---|
| **Trivial** | Fix a typo, rename a variable, format code | Execute directly, brief verify |
| **Small** | Add a field, write a simple function, fix an obvious bug | Phases 1 (quick) → 3 → 4 → 5 |
| **Medium** | Implement a feature, refactor a module, write a test suite | All 5 phases, full detail |
| **Large** | Architecture change, new system, database migration | All 5 phases, plan needs approval |
| **Critical** | Security fix, data migration, production deploy | All 5 phases + doubt-driven review |

**The rule:** When in doubt about the depth, go deeper. The cost of over-planning is a few minutes; the cost of under-planning is hours of rework.

## Anti-Patterns This Prevents

| Anti-Pattern | What Happens Without This Skill | How This Skill Prevents It |
|---|---|---|
| **Shotgun implementation** | Model changes 10 files at once, breaks 3 | One step at a time with verification between steps |
| **Assumption cascade** | Model assumes X, builds on X, X was wrong → everything is wrong | Clarify phase catches and states assumptions explicitly |
| **Scope creep** | "While I'm here, let me also refactor this and add that..." | Plan defines boundaries; changes outside plan need approval |
| **Happy path only** | Works for the demo case, fails everywhere else | Verify phase checks edge cases and error paths |
| **False completion** | "Done!" (but nothing was tested) | Report phase requires verification evidence |
| **Silent failure** | Error occurs, model works around it silently, user doesn't know | Error handling rules require immediate reporting |
| **Premature optimization** | Building for imagined scale before the basic feature works | Plan phase focuses on what's needed now |
| **Analysis paralysis** | Spending hours planning a simple change | Depth matching: trivial tasks skip to execution |

## Integration with Other Skills

This protocol is the BACKBONE that all other skills plug into:

- **anti-hallucination**: Runs continuously across all phases, especially strong during Verify and Report
- **evidence-based-reasoning**: Provides the proof framework for Verify phase
- **error-discipline**: Governs error handling during Execute phase
- **communication-standards**: Governs the format and style of Report phase
- **plan-then-build**: A detailed, approval-gated version of Phase 2 for large tasks
- **verify-before-done**: A detailed, multi-phase version of Phase 4
- **debugging-protocol**: A specialized version of this entire protocol for bug fixing
- **spec-driven-development**: Extends Phase 2 with formal specification documents
