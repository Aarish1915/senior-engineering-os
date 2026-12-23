---
name: evidence-based-reasoning
description: "Back every technical claim with command output, file contents, docs, or explicit unverified flags."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination]
---

# Evidence-Based Reasoning

> Extended discussion guide & examples: `references/evidence-based-reasoning.md`.

## 1. Evidence Hierarchy (Strongest → Weakest)
1. Live execution output in this session (tests, builds, benchmarks, DB queries)
2. Direct source / config / manifest reads (`file:line`)
3. Current official documentation, RFCs, changelogs
4. Reproducible local spikes / minimal repro scripts
5. Secondary engineering blogs / community answers (verify independently)
6. Training memory / intuition (`BELIEVED` — never treat as proof)

## 2. Required Evidence by Action
| Claim / Action | Minimum Proof Required |
|---|---|
| Bug fixed | Repro failed before (or root cause read), test/check passed after |
| Performance gain | Baseline ms/tokens vs after ms/tokens from same script |
| API / flag usage | Opened installed manifest/docs or `--help` output |
| Security safe | Inspected code path + auth/ownership/SQL parameterization check |
| Refactor safe | Grepped all callers + ran regression suite |

## 3. Anti-Patterns
- `"It should work"` / `"Looks good to me"` without running verification.
- Confusing a clean lint/build with runtime correctness or auth safety.
- Cherry-picking one metric while ignoring latency, memory, or false positives.
