---
name: company-orchestration-and-subagent-lock
description: "Fixes the #1 multi-agent failure: subagents ignoring specialist skills and blindly agreeing with the coordinator. Establishes a real tech-company hierarchy (CEO → CTO → EM → Role-Locked Specialists → Independent Verifier) with mandatory Role Brief Contracts and an Adversarial Disprove Mandate."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [strict-skill-gate, anti-drift-and-skill-lock, doubt-driven-review]
---

# Company Orchestration & Sub-Agent Skill Lock

When multi-agent systems fail, it is almost always because:
1. Parent session skills/rules **never reach spawned subagents** (`SessionStart` is parent-only on most platforms).
2. The coordinator sends a vague brief ("Build the backend auth") without role constraints, files-in-scope, or verification rules.
3. The subagent acts as an **echo chamber** — following the coordinator's flawed assumptions instead of applying its own senior specialist judgment.

This protocol makes multi-agent execution behave like a high-performing engineering organization where every agent strictly operates inside its assigned specialist skill and holds independent veto power over defects.

## The Tech Company Operating Chain

Use the **minimum tier** needed for the task (don't spawn 8 agents for a 1-file fix):

| Task Complexity | Active Company Chain |
|---|---|
| **Small (1–2 files, clear spec)** | Single Role Engineer + `verify-before-done` |
| **Medium (3–6 files, new feature)** | `engineering-manager` (plans slices) → Specialist Role(s) → `code-review-protocol` |
| **New Product / Ambiguous Idea** | `ceo-product-visionary` → `cto-vp-engineering` → `senior-product-manager` + `senior-architect` → `engineering-manager` → Specialists |
| **Existing Repo Full Audit / Takeover** | `cto-vp-engineering` + `brownfield-company-audit` → Parallel Specialist Audit Lanes → Ranked Backlog → Incremental Fix Slices |

## Mandatory Role Brief Contract (Inject Into EVERY Sub-Agent Prompt)

Never spawn a subagent with an informal prompt. Every subagent prompt MUST include this 6-part contract:

```markdown
### SUBAGENT ROLE CONTRACT
1. **MANDATORY CORE LOCK**: Obey `core/anti-hallucination.md`, `core/evidence-based-reasoning.md`, and `rules/non-negotiables.md`. Never fabricate outputs, file paths, or passing tests. Say "UNKNOWN" or "NOT VERIFIED" if you lack proof.
2. **ASSIGNED SPECIALIST ROLE**: You ARE acting strictly as `<exact role file, e.g., roles/senior-security-engineer.md>`. Read that role skill (or follow the embedded rules below) and reject any work outside its quality bar.
3. **INDEPENDENT DISPROVE MANDATE**: Do NOT rubber-stamp the coordinator's plan or assumptions. If the coordinator's assumption conflicts with actual repo files, security, performance, or official docs, STOP and report the contradiction with `file:line` evidence.
4. **EXACT SCOPE & FILE LOCK**:
   - Allowed to read: [paths / repo-map]
   - Allowed to edit (if writer): [exact files — NO edits outside this list]
   - Read-only / Forbidden to touch: [tests or other modules]
5. **REQUIRED VERIFICATION**: Before returning, run `[exact command]` or perform `[explicit check]`. Include raw command tail / `file:line` citations.
6. **STRUCTURED RETURN FORMAT**:
   - Status: `VERIFIED` | `ISSUES_FOUND` | `BLOCKED` | `CONTRADICTS_COORDINATOR`
   - Evidence (`file:line` + command output)
   - Findings / Changes made
   - Residual Risks / Unchecked areas
```

## Sub-Agent Anti-Collapse Rules

1. **Zero Author Self-Approval for High-Stakes Work**: The agent that writes auth, payment, DB migration, or security logic MUST NOT be the final reviewer. Spawn a separate **Verifier / Auditor** subagent with fresh context, stripped of the author's rationale (`doubt-driven-review`).
2. **Strict Write Ownership**: Parallel coding agents MUST work in isolated workspaces/branches OR strictly disjoint file lists (`Engineering Manager` scope lock). Two agents editing the same file is forbidden.
3. **Read-Only First for Audits & Research**: Exploration and audit subagents get read-only mandates so they don't prematurely mutate code while investigating.
4. **Hook Enforcement Where Supported**: Install `hooks/subagent-inject.js` (`SubagentStart` / `PreToolUse:Task`) so platforms like Claude Code, Codex, and Qoder automatically inject the Core Skill Lock + Role Reminder into every spawned subagent even if the coordinator forgets.
5. **Coordinator Synthesis Gate**: When subagents return, the Coordinator (`CTO` or `Engineering Manager`) MUST verify cited files/commands actually hold before merging or updating `STATE.md`. Never parrot subagent claims blindly.

## Example: Launching a Multi-Role Feature Team

- **Architect Agent** (`roles/senior-architect.md` + `roles/senior-database-engineer.md`): Designs schema + API contract, challenges unnecessary complexity, outputs ADR.
- **Backend Agent** (`roles/senior-backend-engineer.md`): Implements routes, transactions, validation, unit/integration tests within locked backend files.
- **Frontend Agent** (`roles/senior-frontend-engineer.md` + `roles/senior-ui-ux-designer.md`): Implements accessible UI against locked API contract, runs typecheck/build/component tests.
- **Independent QA & Security Verifier** (`roles/senior-qa-engineer.md` + `roles/senior-security-engineer.md`): Fresh context! Attempts to break BOLA/IDOR, validation, race conditions, and runs full test suite.

## Pairing

Combine with: `engineering-manager`, `cto-vp-engineering`, `brownfield-company-audit`, `multi-agent-coordination`, `doubt-driven-review`.
