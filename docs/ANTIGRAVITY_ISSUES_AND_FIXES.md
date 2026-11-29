# Antigravity & AI Agent Failure Modes — Technical Diagnosis & Fixes

This document captures the real failure modes observed in Antigravity and long-running LLM coding sessions, alongside the concrete engineering countermeasures implemented in V2 of this repository.

## 1. Long-Conversation Skill Drift & Compaction Amnesia
- **Symptom**: Early in a session, the model follows rules cleanly. After 20–40 turns or context compaction, it stops checking files, hallucinates APIs, and forgets verification rules.
- **Root Cause**: Turn-0 instructions sit at the start of context and suffer from attention decay ("lost in the middle") or get dropped when older turns compact.
- **V2 Fix**:
  - `meta/anti-drift-and-skill-lock.md`: Enforces re-reading `AGENTS.md`, `GOAL.md`, `CURRENT_PLAN.md`, `STATE.md`, and `LESSONS_LEARNED.md` every 5 turns.
  - `hooks/session-start.js` + `hooks/prompt-reanchor.js`: Re-injects the compact Skill Lock on `startup|resume|clear|compact` and every 5 turns on `UserPromptSubmit`.
  - Clean session resets backed by 9 small disk memory files eliminate context rot entirely.

## 2. Destroying Already-Working Code ("Clean Rewrite" Trap)
- **Symptom**: While fixing a small bug or adding a feature, the model rewrites a working file from memory and silently drops edge cases, validations, or breaks callers elsewhere.
- **Root Cause**: Editing from stale context without grepping callers or locking existing invariants.
- **V2 Fix**:
  - `meta/ponytail-lean-engineering.md`: Requires grepping ALL callers before changing shared code and choosing minimal surgical diffs over whole-file rewrites.
  - `meta/anti-drift-and-skill-lock.md`: Mandates a Pre-Edit Baseline Invariant check + immediate regression verification + `git diff` review.

## 3. Subagents Ignore Skills & Echo Coordinator Mistakes
- **Symptom**: Subagents spawned for backend/security/QA work ignore specialist checklists and blindly implement or approve the coordinator's broken assumptions.
- **Root Cause**: Parent session context does not inherit into child subagents automatically, and coordinators pass vague briefs without specialist mandates.
- **V2 Fix**:
  - `meta/company-orchestration-and-subagent-lock.md`: Enforces a 6-part **Role Brief Contract** with an explicit **Independent Disprove Mandate** (`CONTRADICTS_COORDINATOR` status) and disjoint file scope locks.
  - `hooks/subagent-inject.js`: Automatically injects the Specialist Lock on `SubagentStart` / `PreToolUse:Task`.

## 4. Brownfield Audits Skip Half the System
- **Symptom**: Asking an AI to "find all bugs in this existing project" yields surface comments on 2 files while missing SQLi/BOLA, race conditions, DB N+1s, broken CI, and frontend empty/offline states.
- **Root Cause**: Single-pass scanning stops as soon as the model finds 3–4 easy style issues.
- **V2 Fix**:
  - `workflows/brownfield-company-audit.md`: Forces deterministic repo mapping first, followed by 8 mandatory isolated lanes (Architecture, Backend, Database, Security, Frontend/UI-UX/Perf, QA, DevOps/SRE, Lean/Debt) requiring `file:line` evidence and ranked P0–P3 slices.

## 5. High Token Burn & Slow Scanning on Large Repos
- **Symptom**: Agents burn tens of thousands of tokens reading full files sequentially on small follow-up tasks.
- **Root Cause**: No structural map or persistent memory between turns.
- **V2 Fix**:
  - `scripts/repo-map.js` (inspired by `ponytail-map.js`): Generates a <2,200-char folder/export map in <2 seconds with **0 LLM tokens**.
  - `meta/fast-repo-intelligence.md`: Prioritizes `STATE.md` → `graphify` knowledge graph → `repo-map.js` → targeted line-range reads.
