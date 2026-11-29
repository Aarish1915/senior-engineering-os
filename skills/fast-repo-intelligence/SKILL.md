---
name: fast-repo-intelligence
description: "Dramatically lowers token usage and speeds up scanning in large repositories. Combines zero-LLM AST/export codebase mapping, graphify knowledge-graph queries, targeted grep + slice reading, and subagent search isolation so small and past tasks execute in seconds."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [context-engineering, ponytail-lean-engineering, project-memory-architecture]
---

# Fast Repo Intelligence & Token-Efficient Scanning

Reading entire directories and 800-line files one-by-one is the slowest, most expensive way to understand a repository — and it causes **context rot** (more irrelevant tokens = weaker attention per token). Use a deterministic hierarchy from **zero tokens → minimum tokens**.

## The Fast-Scan Ladder (Cheapest First)

Stop at the earliest rung that gives you enough context to act safely:

### Rung 1: External Memory First (~200–500 tokens)
Before scanning code, read the project's compressed memory files if present:
- `STATE.md` (what already works, entrypoints, verify commands)
- `CURRENT_PLAN.md` (what is currently in progress)
- `DECISIONS.md` & `LESSONS_LEARNED.md` (existing architecture choices and traps)
If your task is a continuation of past/current work, this saves 10–30 file reads immediately.

### Rung 2: Knowledge Graph Query (`graphify` Pattern — ~500 tokens)
If `graphify-out/graph.json` or `graphify-out/GRAPH_REPORT.md` exists:
- **Always query the graph first** (`graphify query "<question>" --budget 1500`, `graphify path "A" "B"`, or `graphify explain "Node"`) before brute-force grepping.
- Use `--update` incrementally when only a few files changed instead of rebuilding from scratch.
- Treat graph nodes tagged `EXTRACTED` (code AST/file) as grounded, `INFERRED` as hypotheses to verify in source, and `AMBIGUOUS` as flags requiring human clarification.

### Rung 3: Zero-LLM Codebase Map, Pre-Scanner & Memory Sync (`scripts/` — 0 LLM tokens)
Run these three local commands before scanning files manually:
- `node scripts/repo-map.js` — Outputs one compact line per folder of exported functions, CommonJS exports, classes, HTTP routes, and SQL/Prisma tables inside a strict 2,400-char budget (~600 tokens total).
- `node scripts/repo-audit-scanner.js` — Flags hardcoded secrets, silent empty `catch` blocks, SQL string interpolation, unsafe DOM sinks, weak `Math.random()` near auth, missing `.gitignore`/lockfiles, and >500-line god-files in <2s with `file:line` pointers.
- `node scripts/memory-sync.js` — Shows git HEAD, uncommitted files, and exact files modified since the last verified `STATE.md` checkpoint (`--write` after passing tests).

### Rung 4: Locate With Search, Read Only Targeted Ranges
- Search first (`rg -n "symbolName"`, `grep -rn`) for exact definitions, callers, and error strings.
- Read ONLY the relevant function/block (`StartLine`/`EndLine` under 150 lines) plus file headers/imports when editing.
- **Never** dump entire large files (>200 lines) into context unless strictly required.
- **Never** re-read lines already in context unless the file was modified.

### Rung 5: Subagent Search Isolation (For Broad Exploration)
When an audit or trace requires inspecting 15+ unfamiliar files:
- Delegate the noisy search to a read-only researcher subagent (`roles/senior-research-engineer.md`) with a strict return budget ("Return only `file:line` map, data flow summary, and verified signatures in <=400 words").
- Keep raw logs and search dumps OUT of the main implementation context.

## Smart Token-Saving Rules for Small & Past Tasks

| Scenario | Wasteful Habit | Fast, Low-Token Habit |
|---|---|---|
| Fixing a bug in a known function | Read 8 files to "understand the app" | Read `STATE.md` + `grep` all callers of that function + read target function & its test |
| Resuming yesterday's work | Re-read entire git diff and codebase | Read `STATE.md` + `CURRENT_PLAN.md` + `git status` (~300 tokens) |
| Adding a UI widget or helper | Build from scratch in 250 lines | Check `repo-map.js` output first → reuse existing component/utility in 10 lines |
| Running tests/builds | Paste 500 lines of passing logs | Run command, check exit code, inspect ONLY failing specs or `tail -20` |
| Batch edits across independent files | 10 sequential turns | Batch parallel independent reads, then batch parallel edits, then 1 combined verification command |

## Guardrail: Never Trade Safety for Speed

Fast scanning MUST NOT become lazy guessing:
- **Never** assume a function's behavior from its name in `repo-map.js` — open and read the exact lines before changing or calling it.
- **Always** grep every caller before altering a shared function's signature or return shape.

## Pairing

Combine with: `ponytail-lean-engineering`, `project-memory-architecture`, `context-engineering`, `anti-drift-and-skill-lock`.
