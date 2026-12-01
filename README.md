# Senior Engineering OS (`senior-engineering-os`)

Zero-dependency skills, persistent project memory templates, automatic prompt-to-skill routing, graduated mechanical tool gates, and static codebase tooling for AI coding agents and web chat models.

- **77 skill files** across 6 layers (`core`, `roles`, `domains`, `workflows`, `quality`, `meta`), mirrored to `skills/<name>/SKILL.md` for `skills.sh` / Agent Skills discovery and indexed in `skills-index.json`.
- **Zero external runtime dependencies**: `bin/cli.js` (`senior-skills`), `scripts/*.js`, and `hooks/*.js` run on standard Node.js >= 18.
- **Install once globally, works across new & existing repos**: `SessionStart` + `PreInvocation` + `UserPromptSubmit` auto-map the repo, pre-scan P0/P1 traps, and route every prompt or subagent to the right skills without manual reminders.

![Senior Engineering OS Terminal Demo](docs/assets/demo.svg)

---

## Problems Addressed

1. **Having to constantly remind the AI ("use skills")**: `scripts/skill-router.js` classifies every prompt in `<5ms` (`0` LLM tokens) across `TRIVIAL`, `SIMPLE`, `TARGETED`, `FULL_STACK`, `COMPANY`, `INCIDENT`, and `BROWNFIELD_AUDIT` tiers — keeping 1-line fixes fast while automatically injecting specialist checklists on complex tasks and spawned subagents (`invoke_subagent` / `SubagentStart`).
2. **Blind file overwrites & fake "done/tested" claims**: `hooks/ledger.js` implements graduated `PreToolUse` / `PostToolUse` / `Stop` gates — blocking `.env` / hardcoded-secret writes, blocking blind `>40`-line unread file overwrites (while letting surgical edits flow), tracking reads/edits/tests, and firing a single-shot `Stop` check when edited code has unverified changes and a runnable test suite exists (`SENIOR_STRICT_GATES=all` for strict read-before-any-edit).
3. **Subagents ignoring rules or agreeing blindly**: `PreToolUse:invoke_subagent` and `SubagentStart` inspect `{ Role, Prompt }` and automatically inject the matched specialist role skill plus the Independent Disprove Mandate.
4. **Slow context discovery & stale session state**: `scripts/repo-map.js` detects stack + test commands, puts `git status` modified directories first inside a default `2400`-character budget (`SENIOR_MAP_CHARS`), caches in `os.tmpdir()` by git state hash, and `scripts/repo-audit-scanner.js` catches JS/TS, Python, Go, SQL, Next.js, and Docker traps locally.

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

### Install Once Globally (Recommended)

Installs global rules, hooks, scripts, and all 77 skills cleanly across Antigravity (`~/.gemini/config/plugins/senior-engineering-os/`), Claude Code (`~/.claude/`), and Gemini CLI (`~/.gemini/`, preserving personal `GEMINI.md` and creating `.bak` backups before merging JSON settings):

```bash
node bin/cli.js install --platform global --force
node bin/cli.js doctor
```

Or install only Antigravity global plugin:

```bash
node bin/cli.js install --platform antigravity-global --force
```

### Per-Project Install & Git Pre-Commit Hook

```bash
# 1. Scaffold 9 memory templates + repo-map / scanner / router / memory-sync scripts
node /path/to/senior-engineering-os/bin/cli.js init /path/to/your-project

# 2. Install platform config, hooks, and skills
node /path/to/senior-engineering-os/bin/cli.js install --platform antigravity --target /path/to/your-project

# 3. Optional: install staged pre-commit P0 secret/SQLi guard
node /path/to/senior-engineering-os/bin/cli.js hook-install /path/to/your-project
```

Convenience wrappers for project `--platform all`:
- POSIX/macOS/Linux: `./install.sh /path/to/your-project`
- Windows PowerShell: `.\install.ps1 -TargetDir C:\path\to\your-project -Platform all`

---

## Support Tiers by Tool

Runtime enforcement depends on what each host tool supports natively:

| Tool / Environment | Mechanism Installed | Runtime Enforcement |
| --- | --- | --- |
| **Antigravity (`antigravity-global` / `antigravity`)** | Global plugin `~/.gemini/config/plugins/senior-engineering-os/` or project `.agents/` | `SessionStart` pre-scan, `PreInvocation` auto-router + 5-turn lock, `PreToolUse` subagent skill distribution & graduated block, `PostToolUse` ledger, 1-shot `Stop` gate |
| **Claude Code (`claude-global` / `claude`)** | Global `~/.claude/` or project `CLAUDE.md`, `.claude/`, `.claude-plugin/` | `SessionStart`, `SubagentStart`, `UserPromptSubmit` auto-router, `PreToolUse`, `PostToolUse`, `Stop` |
| **Gemini CLI (`gemini-global` / `gemini-cli`)** | `~/.gemini/senior-engineering.md` + merged `settings.json` + `.gemini/skills/`, plus `gemini-extension.json` | Instruction files + skill discovery + CLI tools |
| **OpenAI Codex (`codex`)** | `AGENTS.md`, `.codex/senior-hooks/hooks.resolved.json`, `scripts/` | Hook map generated (`hooks.resolved.json`) |
| **Cursor / Windsurf / Copilot / Aider** | `.cursor/rules/senior-engineering.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.aider.conf.yml` | Rule files + manual CLI tools (`map`, `scan`, `route`, `sync`, `verify`) |
| **Gemini Hydrogen / ChatGPT** | `platform-configs/gemini-hydrogen/*` or exported `senior-skills bundle` prompts | Prompt/custom-instruction tier |

---

## CLI Commands (`bin/cli.js`)

| Command | Purpose |
| --- | --- |
| `node bin/cli.js init [dir] [--force]` | Scaffold `AGENTS.md`..`LESSONS_LEARNED.md` and helper scripts |
| `node bin/cli.js install --platform <name> [--target <dir>] [--force]` | Install `global`, `antigravity-global`, `claude-global`, `gemini-global`, `git-global`, per-project targets, or `all` |
| `node bin/cli.js route "<prompt>" [--subagent] [--json]` | Test zero-LLM 5-tier prompt/subagent skill routing |
| `node bin/cli.js bundle [<bundle>] [--compact \| --full] [--skills a,b] [--budget <n>] [--out <file>]` | Export a prompt bundle (default `--compact` budget: `2600` chars) |
| `node bin/cli.js list [category]` | List skills, `bundles`, or `rules` |
| `node bin/cli.js map [dir]` | Print stack, verify cmd, diff-first symbols, routes, tables & memory status |
| `node bin/cli.js scan [dir]` | Run polyglot static P0–P2 pre-scan (JS/TS, Python, Go, SQL, Next.js, Docker) |
| `node bin/cli.js sync [dir] [--write]` | Compare git HEAD vs recorded checkpoint & flag `>5`-file scope drift |
| `node bin/cli.js hook-install [dir] [--force]` | Install `.git/hooks/pre-commit` staged P0 check |
| `node bin/cli.js eval [--report <file> \| --compare <base> <skilled>]` | Verify scanner on fixture or grade/compare A/B model audit reports |
| `node bin/cli.js doctor [dir] [--archive-conflicts]` | Check memory, global installs, and duplicate loose skill shadowing |
| `node bin/cli.js verify` | Run `scripts/verify.mjs` |

---

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Usage Playbook](docs/USAGE.md)
- [Full Skills Reference (77 Skills + 11 Bundles)](docs/SKILLS_REFERENCE.md)
- [Antigravity Failure Modes & Mitigations](docs/ANTIGRAVITY_ISSUES_AND_FIXES.md)
- [FAQ](docs/FAQ.md)
- [Contributing](docs/CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Changelog](CHANGELOG.md)
