# Installation Guide

**Senior Engineering OS** (`senior-engineering-os`) works with **zero npm dependencies** on Windows, macOS, and Linux (requires Node.js >= 18 for CLI tools and hooks; markdown bundles work anywhere with zero runtime).

## 1. Install From GitHub (`Aarish1915/senior-engineering-os`)

```bash
# Universal Skills CLI
npx skills add Aarish1915/senior-engineering-os

# Antigravity CLI
agy plugin install https://github.com/Aarish1915/senior-engineering-os

# Gemini CLI / Qwen Code
gemini extensions install https://github.com/Aarish1915/senior-engineering-os

# Claude Code (send as two prompts)
/plugin marketplace add Aarish1915/senior-engineering-os
/plugin install senior-engineering-os@senior-engineering-os
```

Or clone directly:
```bash
git clone https://github.com/Aarish1915/senior-engineering-os.git
cd senior-engineering-os
npm link   # optional: exposes `senior-skills` globally
```

## 2. Install Once Globally Across Antigravity, Claude Code & Gemini CLI

To make every new and existing workspace inherit the 77 skills, compact `<24 KB` rules, zero-LLM auto-router, and graduated mechanical ledger hooks automatically:
```bash
node bin/cli.js install --platform global --force
node bin/cli.js doctor
```
Or install only Antigravity global plugin (`~/.gemini/config/plugins/senior-engineering-os/`):
```bash
node bin/cli.js install --platform antigravity-global --force
```
`global` installs cleanly without overwriting your personal `~/.gemini/GEMINI.md`, creating `.bak` backups before merging existing `~/.claude/settings.json` or `~/.gemini/settings.json`. If duplicate loose skills exist under `~/.gemini/config/skills/`, pass `--archive-conflicts` to `doctor` to move duplicates into a timestamped backup folder safely.

## 3. Initialize Any Project Repository

```bash
cd /path/to/your/project
senior-skills init
senior-skills install --platform all
```
Creates (preserving existing customized files unless `--force` is passed):
- `AGENTS.md`, `GOAL.md`, `FIRST_PLAN.md`, `CURRENT_PLAN.md`, `FUTURE_PLAN.md`, `STATE.md`, `DECISIONS.md`, `MISTAKES.md`, `LESSONS_LEARNED.md`
- `scripts/repo-map.js`, `scripts/repo-audit-scanner.js`, `scripts/memory-sync.js`

## 4. Platform Table

| Platform | Command | Installed Artifacts |
|---|---|---|
| **Antigravity (Global Plugin)** | `senior-skills install --platform antigravity-global` | `~/.gemini/config/plugins/senior-engineering-os/` (`plugin.json`, `hooks.json`, `rules/AGENTS.md`, `skills/*/SKILL.md`) |
| **Antigravity (Per Project)** | `senior-skills install --platform antigravity` | `AGENTS.md`, `.agents/rules/senior-engineering.md`, `.agents/hooks.json`, `.agents/skills/*/SKILL.md` |
| **Gemini CLI** | `senior-skills install --platform gemini-cli` | `GEMINI.md`, `.gemini/settings.json` (merged), `.gemini/skills/*/SKILL.md` |
| **Claude Code** | `senior-skills install --platform claude` | `CLAUDE.md`, `.claude/settings.json` (hooks merged), `.claude/senior-hooks/`, `.claude/skills/*/SKILL.md` |
| **OpenAI Codex** | `senior-skills install --platform codex` | `AGENTS.md`, `.codex/senior-hooks/hooks.resolved.json` |
| **Cursor / Windsurf / Copilot / Aider** | `senior-skills install --platform cursor\|windsurf\|copilot\|aider` | `.cursor/rules/senior-engineering.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.aider.conf.yml` |
| **Gemini Hydrogen / ChatGPT** | `senior-skills bundle company-full-team --compact` (or `--full`) | Ready-to-paste system prompt |

## 5. Verify Installation

```bash
senior-skills doctor
node scripts/verify.mjs
```
