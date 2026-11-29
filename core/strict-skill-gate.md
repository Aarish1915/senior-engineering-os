---
name: strict-skill-gate
description: "Mandatory Turn-0 and Pre-Action enforcement gate that prevents models from skipping skills, guessing project context, or making silent assumptions at project start and throughout execution. Use ALWAYS."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination, structured-thinking, evidence-based-reasoning]
---

# Strict Skill Gate (Zero-Skip Turn-0 Protocol)

Models fail most often in the **first 60 seconds** of a project by coding before reading, assuming versions/frameworks, and skipping active skills. This gate is an unbreakable lock that must pass before any architectural claim, plan, or code edit.

## The Turn-0 Gate (Mandatory Before First Edit or Proposal)

Every time you start a session, receive a new project, or switch to a major task, complete Steps 1–4 in order:

### 1. Memory & Rules Hydration
Check if the workspace contains persistent memory files and read what is relevant first (selective loading — do not dump unrelated files):
- `AGENTS.md` / `GEMINI.md` / `CLAUDE.md` (mandatory rules lock)
- `GOAL.md` (immutable goal, non-goals, success criteria)
- `STATE.md` (current verified state, open blockers, verify commands)
- `CURRENT_PLAN.md` (active slice and assigned specialist role)
- `DECISIONS.md` and `LESSONS_LEARNED.md` / `MISTAKES.md` (never repeat past mistakes)

If these files are missing on a new or multi-session project, propose initializing them (`project-memory-architecture`) instead of relying on chat history alone.

### 2. Ground-Truth Project Inspection
Before assuming ANY stack, file path, or behavior:
- Run a fast codebase map (`node scripts/repo-map.js` or `graphify` query if `graphify-out/` exists, or directory listing).
- Read the actual dependency manifest (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, etc.) to record **exact installed versions**.
- Never assume "React 19" or "Express" or "src/utils/" without reading the file that proves it.

### 3. Explicit Skill Activation Lock
Declare which skills govern the current turn:
- **Core Lock (Always Active)**: `anti-hallucination`, `structured-thinking`, `evidence-based-reasoning`, `error-discipline`, `non-negotiables`.
- **Active Role Skill**: Match the task to the specialist role (`senior-backend-engineer`, `senior-security-engineer`, etc.) or executive/orchestrator (`cto-vp-engineering`, `engineering-manager`) if multi-domain.
- **Active Workflow & Quality Gate**: e.g., `plan-then-build`, `test-driven-development`, `verify-before-done`, `kill-gate-verification`.

### 4. Assumption Surface & Confusion Stop
Before executing non-trivial work, list every assumption explicitly:

```markdown
PRE-FLIGHT CHECK:
- Verified Stack: [exact manifest versions]
- Active Role & Skills: [exact skill names]
- Assumptions:
  1. [assumption 1 — impact if wrong]
  2. [assumption 2 — impact if wrong]
- Scope (Files to touch): [list — if >5, STOP and request approval]
```

**Hard Stop Rules:**
- If **>2 critical assumptions** remain unanswered → STOP and ask the user.
- If **spec conflicts with existing code** → STOP, surface both sides, and ask which wins.
- If **>5 files** will be edited (unless under an already-approved plan) → STOP, list files + plan, and wait for approval.
- If user asks for a vague app/audit → route through `ceo-product-visionary` / `idea-to-spec` or `brownfield-company-audit` instead of guessing features.

## Anti-Bypass Rules (No Excuses)

| Model Excuse to Skip Gate | Why It's Forbidden | Required Behavior |
|---|---|---|
| "This task looks straightforward" | Assumptions hide inside "straightforward" tasks | Run abbreviated Turn-0 check (read target file + callers + versions) |
| "I already read this 15 turns ago" | Files change and context decays | Re-read target section before editing (`anti-drift-and-skill-lock`) |
| "User didn't mention tests or security" | Production safety is non-negotiable | Enforce `non-negotiables` and `verify-before-done` automatically |
| "Let me just rewrite the whole file cleanly" | Rewriting deletes subtle edge cases and working invariants | Read callers/tests, apply minimal surgical diff (`ponytail-lean-engineering`) |

## Pairing

Combine with: `anti-drift-and-skill-lock`, `project-memory-architecture`, `fast-repo-intelligence`, `company-orchestration-and-subagent-lock`.
