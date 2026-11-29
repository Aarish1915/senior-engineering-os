---
name: anti-drift-and-skill-lock
description: "Solves context rot, skill amnesia, hallucination escalation, and accidental destruction of working code in long AI conversations and multi-step refactors. Enforces periodic skill re-anchoring, post-compaction recovery, baseline invariant snapshots, and surgical diffing."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [strict-skill-gate, anti-hallucination, session-checkpointing]
---

# Anti-Drift & Skill Lock Protocol

AI models degrade predictably as conversations grow longer ("context rot"): attention spreads thin across 50k–200k tokens, Turn-0 skill rules are forgotten after compaction, hallucinated paths increase, and models rewrite working files from stale memory — destroying previously verified features. This protocol prevents all four failure modes.

## Why Drift Happens (And How to Counter It)

| Drift Mechanism | Symptom in Long Chats | Countermeasure |
|---|---|---|
| **Compaction / Sliding-Window Loss** | Model stops following formatting, safety, or verification rules mid-session | Re-read `AGENTS.md` + `CURRENT_PLAN.md` + `STATE.md` every 5 turns or after any compaction/reset |
| **Stale File Memory** | Model edits based on what a file looked like 20 turns ago, breaking new edits | **Read-Before-Edit Law**: Never edit a file you haven't read in its current state |
| **Destructive Rewrite ("Clean Rewrite" Trap)** | Model replaces a working 200-line module and silently drops edge cases or validations | **Baseline Invariant Snapshot** + minimal surgical patch (`ponytail-lean-engineering`) |
| **Goal & Scope Drift** | Conversation meanders into unrequested refactors and premature abstractions | Check `GOAL.md` and `FIRST_PLAN.md` before adding new modules or features |
| **Thrashing Loop** | Model tries 4 random fixes in a row, breaking 3 other files | **2-Failure Stop Rule** + `git diff` inspection + log failure in `MISTAKES.md` |

## The Anti-Drift Re-Anchor Cycle (Every 5 Turns or Major Milestone)

Whenever a conversation spans >5 edits, feels sluggish, or recovers from context compaction, perform a 15-second **Re-Anchor Check** before acting:

1. **Reload Ground Truth from Disk (Never Trust Chat Summary Alone)**:
   - Re-read `AGENTS.md` (active rules lock)
   - Re-read `GOAL.md` + `CURRENT_PLAN.md` (are we still on target?)
   - Re-read `STATE.md` + `MISTAKES.md` / `LESSONS_LEARNED.md` (what is already verified working, and what bugs must we never reintroduce?)
2. **Audit What Currently Works (`Baseline Snapshot`)**:
   - Before modifying a working feature, list its **Verified Invariants**:
     - Existing exported signatures & callers (grep all callers!)
     - Existing passing tests / verification command (`node scripts/verify.mjs` or `npm test`)
     - Security & validation guards currently in place
   - Run `git status` / `git diff` to verify workspace cleanliness before risky changes.
3. **Emit a Mini Skill Lock Header** (internally or in disk state):
   - `[LOCK: anti-hallucination | verify-before-done | active-role: <role> | goal-aligned: yes]`

## Protecting Working Versions ("Never Destroy Good Code")

1. **Green Checkpoint Before Risky Edits**: Ensure existing tests pass (`git commit` or note verified baseline state in `STATE.md`) BEFORE refactoring working logic.
2. **Minimal Surgical Diffs Over Full-File Overwrites**: Prefer targeted `edit_file` replacements over rewriting whole files unless >70% of the file genuinely changes.
3. **Diff Review Against Invariants**: After every edit, inspect `git diff` specifically asking:
   - Did I accidentally delete any validation, error handler, comment explaining *why*, or edge-case branch?
   - Did I break any caller outside this file? (Grep all callers!)
4. **Immediate Regression Run**: Run the full relevant test suite + verification script — not just one happy-path check.
5. **Instant Revert Over Guessing**: If a change degrades previously passing functionality and two targeted fixes fail, revert (`git checkout -- <file>`) back to the last green state, log in `MISTAKES.md`, and re-plan.

## Context Hygiene Rules (Preventing Context Rot)

- **Offload large reads/searches to fresh subagents** so 5,000-line logs or multi-file explorations don't pollute the main builder's attention window.
- **Checkpoint and start fresh sessions** cleanly between major phases using `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md`. A fresh context + crisp 60-line disk state outperforms a bloated 150-turn chat every time.
- **Keep hooks active** where supported (`hooks/prompt-reanchor.js` + `hooks/session-start.js`) so rules re-inject automatically on `compact`, `resume`, and `UserPromptSubmit`.

## Pairing

Combine with: `strict-skill-gate`, `project-memory-architecture`, `fast-repo-intelligence`, `ponytail-lean-engineering`, `verify-before-done`.
