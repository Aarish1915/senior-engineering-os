---
name: agent-loop-design
description: "Senior engineering guide for designing, building, and debugging AI agent loops and tool harnesses: plan-act-observe-verify cycles, tool interface design, context budgets, runaway stop conditions, loop/thrash detection, and harness-level security."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [senior-ai-ml-engineer, error-discipline, evidence-based-reasoning]
---

# Agent Loop & Harness Design

An agent is a loop around a model: **the model proposes, the harness disposes.** Reliability comes far more from sharp tools, clear observations, independent verifiers, and hard stop limits than from clever wording in a system prompt.

## 1. Choose the Simplest Pattern That Works

Prefer in order (only move down when simpler options measurably fail):
1. **Single well-structured LLM call** (classification, extraction, summary)
2. **Deterministic workflow / prompt chain** (known stages controlled by code)
3. **Router + specialized handlers** (distinct input categories)
4. **Evaluator-optimizer loop** (generate → grade with rubric/tests → revise, bounded)
5. **Autonomous ReAct / coding agent** (open-ended file/tool exploration where steps aren't fixed in advance)

Remember **compounding reliability**: 95% per-step accuracy over 20 serial steps yields only ~36% end-to-end reliability (`0.95^20`). Keep loops short, checkpoint state to disk, and verify between slices.

## 2. Tool Design Rules (Highest-Leverage Harness Surface)

- **Sharp, non-overlapping tools**: Consolidate chatty 3-call sequences into one atomic tool when they always happen together.
- **Typed JSON schemas + instructive errors**: Don't just fail with `Invalid input`; return `"path must be absolute; got 'src/a.ts'. Pass '/repo/src/a.ts'"`.
- **Context-friendly outputs**: Truncate/paginate giant logs (never dump 50,000 tokens of raw stdout into context). Return concise summaries + file pointers.
- **Safety lives in code, not prompts**: Enforce allowlists, sandboxing, dry-run flags, confirmation gates, and read/write separation at the tool execution layer.

## 3. Verification, Gaming Defense & Stop Conditions

- **The Feedback Law**: Loops only improve against observable signals (compilers, unit tests, type checks, HTTP responses, DOM screenshots).
- **Guard against Goodhart's Law**: Never let a bug-fixing agent edit or delete read-only test suites without explicit approval; run held-out assertions when grading agent performance.
- **Mandatory Stop Conditions (Every Loop Needs All Five)**:
  1. **Success gate**: Objective check passed with real evidence
  2. **Iteration & step cap**: Max turns / max tool calls
  3. **Token & cost budget**: Hard dollar/token ceiling per run
  4. **Wall-clock timeout**: Hard runtime limit
  5. **Thrash / no-progress detector**: Hash recent `(action, error)` pairs — after 2 identical failures, force a different strategy or halt cleanly and save state to `STATE.md`.

## 4. Symptom → Root Cause → Fix Table

| Symptom | Likely Harness/Prompt Cause | Fix |
|---|---|---|
| Repeats same failing tool call | Unhelpful error message; no thrash detector | Return actionable fix hints; abort after 2 repeats |
| Declares victory early | Self-assessed "looks good" without execution check | Require executable test/diff output before termination |
| Burns tokens reading giant dumps | Unbounded tool stdout | Paginate outputs; keep summaries <=2KB |
| Drifts off goal in long runs | Context bloat; state kept only in chat | Persist `CURRENT_PLAN.md` + `STATE.md`; restart fresh session per milestone |
| Weakens tests to pass | Test files writable by coding agent | Separate `TEST` vs `CODE` roles or review test diffs strictly |

## Pairing

Combine with: `senior-ai-ml-engineer`, `multi-agent-coordination`, `self-healing-loop`, `context-engineering`.
