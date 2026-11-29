---
name: multi-agent-coordination
description: "Patterns and conflict-avoidance rules for coordinating multiple parallel agents: topology selection, worktree/file isolation, message contracts, independent critic verification, budget caps, and clean merge synthesis."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [company-orchestration-and-subagent-lock, agent-loop-design, engineering-manager]
---

# Multi-Agent Coordination Patterns

Multi-agent execution multiplies throughput on parallelizable work AND multiplies cost, coordination bugs, and merge conflicts if done sloppily. Use multiple agents only when isolation, breadth, or independent verification justifies the overhead.

## When to Use Multi-Agent vs Single Agent

| Use Multi-Agent When | Keep Single Agent When |
|---|---|
| Broad exploration/audit across disjoint modules (Frontend vs Backend vs Security) | Small 1–3 file edit with clear local scope |
| Author vs independent fresh-context Verifier (`doubt-driven-review`) | Tight sequential steps sharing mutable state |
| Parallel research across independent docs/code paths | Simple bug fix in one module |
| Task exceeds one clean context window | Cost/latency budget is tight |

## Topology Patterns

1. **Orchestrator-Workers (Default for Engineering Teams)**: `Engineering Manager` or `CTO` decomposes into disjoint slices → Role-locked specialists execute → `Verifier` checks output.
2. **Parallel Audit Fan-Out → Synthesis**: Read-only specialists audit Security, Backend, DB, Frontend, QA, DevOps in parallel → Coordinator deduplicates and ranks P0–P3.
3. **Generator → Fresh-Context Critic**: Builder produces code + tests → Separate Critic agent with zero builder reasoning attempts to break it.

## Hard Coordination Rules

1. **Disjoint Write Ownership**: Parallel writers MUST use isolated git branches/worktrees OR strictly non-overlapping file paths. Never let two agents write the same file concurrently.
2. **Typed Handoffs Over Chatty Loops**: Pass structured Role Brief Contracts and require concise structured return payloads (`Status`, `Evidence`, `Files`, `Risks`). Never allow open-ended agent-to-agent chatter loops.
3. **Fan-Out & Depth Caps**: Bound max concurrent workers and forbid recursive sub-sub-agent spawning unless explicitly budgeted.
4. **Trust-Verify at Merge Boundary**: Before accepting worker results, coordinator runs `git diff --stat` and `verify-before-done` across the combined codebase to catch cross-slice integration breaks.

## Pairing

Combine with: `company-orchestration-and-subagent-lock`, `engineering-manager`, `brownfield-company-audit`.
