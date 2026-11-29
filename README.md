# 🧠 Senior Engineering OS (`senior-engineering-os`)

> Transform ANY AI model (**Antigravity**, **Gemini Hydrogen**, **Gemini CLI**, **Claude Code**, **OpenAI Codex**, **GPT**, **Cursor**, **Windsurf**, **Copilot**, **Aider**) into a disciplined, truthful, full-stack tech company — from CEO/CTO ideation and zero-LLM codebase scanning to verification-gated production shipping.

[![Verify Senior Engineering OS](https://github.com/Aarish1915/senior-engineering-os/actions/workflows/verify.yml/badge.svg)](https://github.com/Aarish1915/senior-engineering-os/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## Why This Exists (Real AI Failure Modes Solved)

AI coding assistants routinely break down in 6 predictable ways:
1. **Skill drift & amnesia in long chats** → Solved with native runtime anti-drift hooks (`hooks/agy-hook.js`, `hooks/prompt-reanchor.js`), `meta/anti-drift-and-skill-lock.md`, and 9 persistent disk memory files.
2. **Skipping skills & guessing versions at project start** → Solved with `core/strict-skill-gate.md` (mandatory Turn-0 Ground-Truth Gate).
3. **Subagents ignoring their skills & echoing the coordinator** → Solved with `meta/company-orchestration-and-subagent-lock.md` (**Independent Disprove Mandate**) + runtime subagent prompt injection (`hooks/agy-hook.js` `PreToolUse:invoke_subagent`, `hooks/subagent-inject.js`).
4. **Brownfield audits skipping half the stack** → Solved with `workflows/brownfield-company-audit.md` (8 isolated specialist lanes ranked P0–P3).
5. **Missing business/leadership thinking** → Solved with full company hierarchy: **CEO** → **CTO** → **Engineering Manager** → **Principal/Staff** → **16 Senior Specialists**.
6. **Slow scanning & massive token burn on large repos** → Solved with zero-LLM `scripts/repo-map.js` + `scripts/repo-audit-scanner.js` + `scripts/memory-sync.js`, `graphify` query-first patterns, and `meta/ponytail-lean-engineering.md`.

---

## ⚡ Quick Install (Zero Dependencies — Node.js >=18)

### Option 1: Native Ecosystem Plugins & Skills CLI
```bash
# Universal Skills CLI (skills.sh)
npx skills add Aarish1915/senior-engineering-os

# Antigravity CLI
agy plugin install https://github.com/Aarish1915/senior-engineering-os

# Gemini CLI / Qwen Code
gemini extensions install https://github.com/Aarish1915/senior-engineering-os

# Claude Code (run as two prompts)
/plugin marketplace add Aarish1915/senior-engineering-os
/plugin install senior-engineering-os@senior-engineering-os
```

### Option 2: Clone + Global / Project CLI (`senior-skills`)
```bash
git clone https://github.com/Aarish1915/senior-engineering-os.git
cd senior-engineering-os
npm link   # installs `senior-skills` globally (or run `node bin/cli.js`)
```

Install into **core Antigravity globally** (`~/.gemini/config/plugins/senior-engineering-os/`):
```bash
senior-skills install --platform antigravity-global
```

Or initialize **any project repository**:
```bash
cd /path/to/your/project
senior-skills init                        # Scaffolds 9 memory files + zero-LLM scripts
senior-skills install --platform all      # Installs rules/skills/hooks across platforms
senior-skills map                         # Fast <2s symbol/route/SQL map (0 LLM tokens)
senior-skills scan                        # Fast <2s static P0-P2 security/mistake pre-scan
senior-skills sync                        # Check git HEAD vs last verified checkpoint
```

### Option 3: Windows PowerShell / Linux / macOS One-Step Scripts
```powershell
.\install.ps1 -TargetDir "C:\path\to\your\project" -Platform all
```
```bash
./install.sh /path/to/your/project all
```

### Option 4: Paste Directly Into Gemini Hydrogen / ChatGPT / API
```bash
node bin/cli.js bundle company-full-team --compact
node bin/cli.js bundle company-full-team --full --out prompt.md
node bin/cli.js bundle brownfield-company-audit --full --out audit-prompt.md
node bin/cli.js bundle --skills senior-backend-engineer,senior-security-engineer --out custom.md
```
Or copy directly from [`platform-configs/gemini-hydrogen/system-prompt.md`](./platform-configs/gemini-hydrogen/system-prompt.md).

---

## 🗂️ Architecture Overview (75 Skills + Zero-LLM Tooling)

| Layer | Folder | Count | Purpose |
|---|---|---|---|
| **Layer 0: Core** | `core/` | 6 | Epistemic honesty (`VERIFIED`/`BELIEVED`/`UNKNOWN`), Turn-0 strict skill gate, structured thinking, error & comms discipline |
| **Layer 1: Company & Roles** | `roles/` | 20 | `ceo-product-visionary`, `cto-vp-engineering`, `engineering-manager`, `principal-staff-engineer`, `senior-platform-engineer` + 15 senior IT specialists |
| **Layer 2: Domains** | `domains/` | 18 | API Design, Database, System Design, Cloud Infra, AppSec Bible, Performance, Data Pipelines, UI/UX Laws, Mobile, AI Apps, Prompt Engineering, Compliance/GDPR/Licensing, Testing/QA Mastery, Observability/SRE, Integrations/Webhooks, Monorepo/Legacy, i18n/l10n, MLOps/LLMOps |
| **Layer 3: Workflows** | `workflows/` | 14 | `brownfield-company-audit`, `ci-cd-pipeline`, `deprecation-and-cleanup`, `git-workflow`, `idea-to-spec`, `research-protocol`, `spec-driven-development`, `plan-then-build`, `incremental-implementation`, `test-driven-development`, `code-review-protocol`, `debugging-protocol`, `migration-protocol`, `shipping-protocol` |
| **Layer 4: Quality Gates** | `quality/` | 7 | `self-healing-loop`, `verify-before-done`, `doubt-driven-review`, `kill-gate-verification`, `source-verification`, `security-hardening-pass`, `production-readiness` |
| **Layer 5: Meta & Anti-Drift** | `meta/` | 10 | `anti-drift-and-skill-lock`, `company-orchestration-and-subagent-lock`, `fast-repo-intelligence`, `project-memory-architecture`, `ponytail-lean-engineering`, `context-engineering`, `agent-loop-design`, `prompt-self-improvement`, `multi-agent-coordination`, `session-checkpointing` |
| **Standard Exports** | `skills/*/SKILL.md` | 75 | Auto-exported progressive-disclosure skills + `skills-index.json` |
| **Memory Templates** | `templates/` | 9 | `AGENTS.md`, `GOAL.md`, `FIRST_PLAN.md`, `CURRENT_PLAN.md`, `FUTURE_PLAN.md`, `STATE.md`, `DECISIONS.md`, `MISTAKES.md`, `LESSONS_LEARNED.md` |
| **Evals, Bundles & Hooks** | `evals/`, `bundles/`, `hooks/` | 6 / 11 / 5 | A/B benchmark fixture + grader (`evals/`), curated bundles, and Antigravity + Claude/Codex anti-drift hooks |

---

## 🧪 Verify & Benchmark Any Model

```bash
node scripts/verify.mjs
node bin/cli.js eval
```
Validates YAML frontmatter & depth across all **75 skill files**, `skills/*/SKILL.md` export parity, `skills-index.json`, 9 memory templates, `repo-map.js` + `repo-audit-scanner.js`, Antigravity & Claude/Codex runtime hook contracts, `cli.js init` / `install` / `bundle`, and the `evals/fixtures/broken-shop-api` benchmark.

---

## 📚 Documentation
- [`docs/INSTALLATION.md`](./docs/INSTALLATION.md) — Setup guide across all platforms
- [`docs/USAGE.md`](./docs/USAGE.md) — Daily workflows (Greenfield Company Mode, Brownfield Audit, Long-Session Memory, A/B Evals)
- [`docs/ANTIGRAVITY_ISSUES_AND_FIXES.md`](./docs/ANTIGRAVITY_ISSUES_AND_FIXES.md) — Technical root causes of agent drift and fixes
- [`docs/SKILLS_REFERENCE.md`](./docs/SKILLS_REFERENCE.md) — Complete directory of all 75 skills and 11 bundles
- [`CHANGELOG.md`](./CHANGELOG.md), [`SECURITY.md`](./SECURITY.md), [`docs/FAQ.md`](./docs/FAQ.md), [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md)

---

**License**: MIT — Built by **Aarish Ali**.
