# Senior Engineering OS (`senior-engineering-os`)

Structured engineering skills, persistent project memory templates, lifecycle hooks, and zero-dependency codebase tooling for AI coding agents and interactive web models.

- **75 skill files** across 6 layers (`core`, `roles`, `domains`, `workflows`, `quality`, `meta`), mirrored to `skills/<name>/SKILL.md` for `skills.sh` / Agent Skills discovery and indexed in `skills-index.json`.
- **Zero external runtime dependencies**: `bin/cli.js` (`senior-skills`), `scripts/*.js`, and `hooks/*.js` run on standard Node.js >= 18.
- **Persistent project memory**: 9 markdown state templates (`AGENTS.md`, `GOAL.md`, `FIRST_PLAN.md`, `CURRENT_PLAN.md`, `FUTURE_PLAN.md`, `STATE.md`, `DECISIONS.md`, `MISTAKES.md`, `LESSONS_LEARNED.md`).

---

## Problems Addressed

1. **Long-conversation skill drift**: After multiple edits or context compaction, agents drop constraints and rewrite working files from partial memory. Runtime hooks re-anchor rules at session start, every 5 turns (`SENIOR_REANCHOR_TURNS`), and on high-risk keywords (`audit`, `ship`, `migrate`, `security`, `refactor`, `brownfield`).
2. **Skipped Turn-0 checks & fabricated claims**: Enforces a verification gate separating `VERIFIED`, `BELIEVED`, and `UNKNOWN`, and requires command output before claiming code is fixed or tested.
3. **Uncontrolled subagent delegation**: Subagents often start without parent rules or blindly agree with flawed coordinator assumptions. `PreToolUse` / `SubagentStart` hooks inject a mandatory Role Brief Contract and an Independent Disprove Mandate.
4. **Shallow repository reviews**: `workflows/brownfield-company-audit.md` enforces structured passes across architecture, backend/concurrency, database, security, frontend/UI-UX, QA, DevOps, and tech-debt cleanup.
5. **Wasted context reading whole directories**: `scripts/repo-map.js` extracts exported symbols, routes, SQL tables, and Prisma models locally inside a default `2400`-character budget (`SENIOR_MAP_CHARS`) using zero LLM tokens.

---

## Quick Start

```bash
git clone https://github.com/Aarish1915/senior-engineering-os.git
cd senior-engineering-os
```

Or install skills directly via the Agent Skills CLI:

```bash
npx skills add Aarish1915/senior-engineering-os
```

### Verify Locally

```bash
node scripts/verify.mjs
node bin/cli.js eval
```

### Antigravity Global Plugin Install

Installs `plugin.json`, `hooks.json`, `rules/AGENTS.md`, `hooks/`, `scripts/`, and all 75 `skills/<name>/SKILL.md` into `~/.gemini/config/plugins/senior-engineering-os/`:

```bash
node bin/cli.js install --platform antigravity-global
```

Pass `--force` when updating an existing installation.

### Per-Project Install

Run inside or targeting any application repository:

```bash
# 1. Scaffold 9 memory templates + repo-map / scanner / memory-sync scripts
node /path/to/senior-engineering-os/bin/cli.js init /path/to/your-project

# 2. Install platform config, hooks, and skills
node /path/to/senior-engineering-os/bin/cli.js install --platform antigravity --target /path/to/your-project
# Supported --platform values:
#   antigravity-global | antigravity | claude | codex | gemini-cli |
#   cursor | windsurf | copilot | aider | gemini-hydrogen | chatgpt | all
```

Convenience wrappers for `--platform all`:

- POSIX/macOS/Linux: `./install.sh /path/to/your-project`
- Windows PowerShell: `.\install.ps1 -TargetDir C:\path\to\your-project -Platform all`

---

## Support Tiers by Tool

Runtime enforcement depends on what each host tool supports natively:

| Tool / Environment | Mechanism Installed | Runtime Hook Support |
| --- | --- | --- |
| **Antigravity (Global)** | `~/.gemini/config/plugins/senior-engineering-os/` (`plugin.json`, `hooks.json`, `rules/AGENTS.md`, `skills/`) | `SessionStart`, `PreInvocation` re-anchor, `PreToolUse:invoke_subagent` |
| **Antigravity (Project)** | `AGENTS.md`, `.agents/rules/senior-engineering.md`, `.agents/hooks.json`, `.agents/hooks/`, `.agents/skills/` | `SessionStart`, `PreInvocation`, `PreToolUse:invoke_subagent` |
| **Claude Code** | `CLAUDE.md`, `.claude/senior-hooks/`, `.claude/settings.json` (merged), `.claude/skills/`, or plugin via `.claude-plugin/` | `SessionStart`, `SubagentStart`, `UserPromptSubmit` |
| **OpenAI Codex** | `AGENTS.md`, `.codex/senior-hooks/hooks.resolved.json`, `scripts/` | Hook map generated (`hooks.resolved.json`) |
| **Gemini CLI** | `GEMINI.md`, `.gemini/settings.json` (merged), `.gemini/skills/`, `scripts/`, plus `gemini-extension.json` | Instruction files + skill discovery + CLI scripts |
| **Cursor / Windsurf / Copilot / Aider** | `.cursor/rules/senior-engineering.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.aider.conf.yml` | Rule files + manual CLI scripts (no native lifecycle hooks) |
| **Gemini Hydrogen / ChatGPT** | `platform-configs/gemini-hydrogen/*` or exported `senior-skills bundle` prompts | Prompt/custom-instruction tier |

Note: `--platform all` installs project configs for `antigravity`, `gemini-cli`, `cursor`, `windsurf`, `copilot`, `claude`, and `gemini-hydrogen`, plus `scripts/`. Install `codex`, `aider`, `chatgpt`, or `antigravity-global` explicitly when needed.

---

## CLI Commands (`bin/cli.js`)

| Command | Purpose |
| --- | --- |
| `node bin/cli.js init [dir] [--force]` | Scaffold `AGENTS.md`..`LESSONS_LEARNED.md` and `scripts/{repo-map,repo-audit-scanner,memory-sync}.js` |
| `node bin/cli.js install --platform <name> [--target <dir>] [--force]` | Install platform rules, hooks, and skills |
| `node bin/cli.js bundle [<bundle>] [--compact \| --full] [--skills a,b] [--budget <n>] [--out <file>]` | Export a prompt bundle (default `--compact` budget: `2600` chars) |
| `node bin/cli.js list [category]` | List skills, `bundles`, or `rules` |
| `node bin/cli.js map [dir]` | Print exported symbols, routes, tables, and memory file status (`0` LLM tokens) |
| `node bin/cli.js scan [dir]` | Run deterministic static security/correctness pre-scan |
| `node bin/cli.js sync [dir] [--write]` | Compare git HEAD vs recorded checkpoint (`.senior-skills-sync.json`) |
| `node bin/cli.js eval [--report <file>]` | Verify scanner against `evals/fixtures/broken-shop-api/` or grade an audit report |
| `node bin/cli.js doctor [dir]` | Check memory files, helper scripts, `graphify-out/graph.json`, and active configs |
| `node bin/cli.js verify` | Run `scripts/verify.mjs` |

---

## Repository Layout

```text
senior-engineering-skills/
├── AGENTS.md                 # Repository self-enforcement rules
├── plugin.json               # Antigravity root plugin manifest
├── hooks.json                # Antigravity lifecycle hook config
├── gemini-extension.json     # Gemini CLI extension manifest
├── .claude-plugin/           # Claude Code plugin & marketplace manifests
├── bin/cli.js                # Zero-dependency CLI entry point
├── core/                     # 6 foundational honesty & gating skills
├── roles/                    # 20 executive & senior engineer roles
├── domains/                  # 18 deep technical domain references
├── workflows/                # 14 execution & audit playbooks
├── quality/                  # 7 verification, review, and security gates
├── meta/                     # 10 anti-drift, memory, and context-efficiency skills
├── skills/                   # 75 skills exported as <name>/SKILL.md + skills-index.json
├── bundles/                  # 11 curated role/task prompt compositions
├── rules/                    # Compact always-on enforcement rules (<= 24 KB)
├── templates/                # 9 persistent markdown memory templates
├── platform-configs/         # Templates for 9 coding tools & web models
├── hooks/                    # Antigravity, Claude Code & Codex hook handlers
├── scripts/                  # verify.mjs, repo-map.js, repo-audit-scanner.js, memory-sync.js, installers
├── evals/                    # Broken benchmark fixture + deterministic grader
└── docs/                     # Setup, usage, troubleshooting, and skill index
```

---

## Benchmark & Static Eval Fixture

`evals/fixtures/broken-shop-api/` contains 12 intentional defects spanning SQL injection, BOLA/IDOR, hardcoded secrets, weak OTP randomness, inventory race conditions, missing idempotency, empty `catch` blocks, float money columns, `dangerouslySetInnerHTML`, fetch waterfalls, non-semantic interactive `<div>`s, and missing test scripts.

- Run static self-check (`repo-map.js` + `repo-audit-scanner.js`): `node bin/cli.js eval`
- Grade an LLM audit markdown report against all 12 defects: `node evals/grade.mjs --report audit-output.md`

---

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Usage Playbook](docs/USAGE.md)
- [Full Skills Reference (75 Skills + 11 Bundles)](docs/SKILLS_REFERENCE.md)
- [Antigravity Failure Modes & Mitigations](docs/ANTIGRAVITY_ISSUES_AND_FIXES.md)
- [FAQ](docs/FAQ.md)
- [Contributing](docs/CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Changelog](CHANGELOG.md)
