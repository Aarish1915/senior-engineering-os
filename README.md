# Senior Engineering OS (`senior-engineering-os`)

Zero-dependency, benchmark-verified skills, persistent memory templates, precision prompt/subagent auto-routing, graduated mechanical tool gates, and low-token codebase tooling for AI coding agents and web models.

- **77 progressive-disclosure skills** (`core`, `roles`, `domains`, `workflows`, `quality`, `meta`), mirrored to `skills/<name>/SKILL.md` with Tier-3 `references/<name>.md` for extended templates/examples.
- **Zero external runtime dependencies**: `bin/cli.js` (`senior-skills`), `scripts/*.js`, and `hooks/*.js` run on standard Node.js >= 18.
- **Verified low-token footprint**: `1,684` metadata tokens across all 77 skills (`0 > 180` chars), `52` avg tokens per routed turn, **24/24 (100%)** router accuracy with **0 false positives**.

![Senior Engineering OS Terminal Demo](docs/assets/demo.svg)

---

## Measured Benchmarks (`v4.0.0` → `v5.0.0`)

Captured via `node bin/cli.js bench` (`evals/results/baseline-v4.json` vs `evals/results/after-v5.json`):

| Metric | `v4.0.0` Baseline | `v5.0.0` Measured | Change |
| --- | --- | --- | --- |
| Always-on skill metadata (`77` skills) | `4,250` tok (`64 > 180c`) | **`1,684` tok** (`0 > 180c`) | **−60.4%** |
| Top-12 heaviest skill bodies | `30,902` tok | **`14,134` tok** (Tier-3 refs preserved) | **−54.3%** |
| Full corpus (`77` `SKILL.md` bodies) | `83,961` tok | **`55,875` tok** | **−33.5%** |
| `rules/AGENTS.md` size | `2,883` B | **`1,792` B** | **−37.8%** |
| `SessionStart` payload | `446` tok (`658.7` ms) | **`331` tok** (`566.7` ms) | **−25.8% tok / −14% ms** |
| `PreInvocation` turn 1 payload | `133` tok | **`93` tok** | **−30.1%** |
| `PreToolUse:invoke_subagent` payload | `250` tok | **`128` tok** | **−48.8%** |
| 30-turn simulated hook session | `4,718` tok (`9` re-anchors) | **`1,923` tok** (`0` re-anchors) | **−59.2%** |
| Router (24 labeled probes) | `18/24` (75%), `FP=4`, `92` tok | **`24/24` (100%), `FP=0`, `52` tok** | **+25 pp / 0% FP / −43% tok** |
| `fast-find` target localization | — | **`recall@5 = 100%`, max `190` tok** | New (`scripts/fast-find.js`) |
| `log-prune` (300-line failing log) | — | **`98.3%` compressed (`16,476c → 274c`)** | New (`scripts/log-prune.js`) |
| Eval fixture self-check | JS `7/7` | **JS `7/7` + Polyglot `9/9` (PY/GO/Next/Docker)** | Expanded |

*(Note: Individual Windows hook invocations remain bounded by bare `node.exe` process startup ~70–150 ms; run `node bin/cli.js bench` locally to inspect your machine's numbers.)*

---

## Quick Start

```bash
git clone https://github.com/Aarish1915/senior-engineering-os.git
cd senior-engineering-os
node scripts/verify.mjs
node bin/cli.js bench
node bin/cli.js eval
```

Or install skills directly via the Agent Skills CLI:

```bash
npx skills add Aarish1915/senior-engineering-os
```

### Install Once Globally (Recommended)

Installs global rules, hooks, scripts, and all 77 skills cleanly across Antigravity (`~/.gemini/config/plugins/senior-engineering-os/`), Claude Code (`~/.claude/`), and Gemini CLI (`~/.gemini/`, preserving personal `GEMINI.md` and creating `.bak` backups before merging JSON settings):

```bash
node bin/cli.js install --platform global --force
node bin/cli.js doctor --tokens
```

### Per-Project Install & Git Pre-Commit Hook

```bash
node /path/to/senior-engineering-os/bin/cli.js init /path/to/your-project
node /path/to/senior-engineering-os/bin/cli.js install --platform antigravity --target /path/to/your-project
node /path/to/senior-engineering-os/bin/cli.js hook-install /path/to/your-project
```

Convenience wrappers for project `--platform all`:
- POSIX/macOS/Linux: `./install.sh /path/to/your-project`
- Windows PowerShell: `.\install.ps1 -TargetDir C:\path\to\your-project -Platform all`

---

## Support Tiers by Tool

| Tool / Environment | Mechanism Installed | Runtime Enforcement |
| --- | --- | --- |
| **Antigravity (`antigravity-global` / `antigravity`)** | `~/.gemini/config/plugins/senior-engineering-os/` or project `.agents/` | `SessionStart` (shared `gitSnapshot` + static pre-scan), `PreInvocation` auto-router + 15-turn lock, `PreToolUse` subagent skill distribution & graduated block, `PostToolUse` ledger + syntax check, 1-shot `Stop` gate |
| **Claude Code (`claude-global` / `claude`)** | Global `~/.claude/` or project `CLAUDE.md`, `.claude/`, `.claude-plugin/` | `SessionStart`, `SubagentStart`, `UserPromptSubmit` auto-router, `PreToolUse`, `PostToolUse`, `Stop` |
| **Gemini CLI (`gemini-global` / `gemini-cli`)** | `~/.gemini/senior-engineering.md` + merged `settings.json` + `.gemini/skills/` | Instruction files + skill discovery + CLI tools |
| **OpenAI Codex (`codex`)** | `AGENTS.md`, `.codex/senior-hooks/hooks.resolved.json`, `scripts/` | Hook map generated (`hooks.resolved.json`) |
| **Cursor / Windsurf / Copilot / Aider** | `.cursor/rules/senior-engineering.mdc`, `.windsurfrules`, `.github/copilot-instructions.md`, `.aider.conf.yml` | Rule files + CLI tools |
| **Gemini Hydrogen / ChatGPT** | `platform-configs/gemini-hydrogen/*` or exported `senior-skills bundle` | Prompt/custom-instruction tier |

---

## CLI Commands (`bin/cli.js`)

| Command | Purpose |
| --- | --- |
| `init [dir] [--force]` | Scaffold `AGENTS.md`..`LESSONS_LEARNED.md` and helper scripts |
| `install --platform <name> [--target <dir>] [--force]` | Install `global`, `antigravity-global`, `claude-global`, `gemini-global`, `git-global`, per-project targets, or `all` |
| `map [dir]` | Stack, verify cmd, diff-first & hub-ranked symbols, routes, tables |
| `find "<query>" [dir]` | Zero-LLM symbol/caller/BM25 locator (`<=300` tokens) |
| `prune [file] [--budget <n>]` | SWE-agent ACI log/error deduplicator & secret/PII redactor |
| `scan [dir] [--changed]` | Polyglot static P0–P2 pre-scan (JS/TS, Python, Go, Next.js, Docker) |
| `route "<prompt>" [--subagent] [--json]` | Precision zero-LLM task/subagent skill selector |
| `sync [dir] [--write]` | Git HEAD vs checkpoint freshness + `>5`-file scope-drift warning |
| `hook-install [dir] [--force]` | Install `.git/hooks/pre-commit` staged P0 guard |
| `eval [--report <f> \| --compare <b> <s>]` | Verify JS + Polyglot fixtures or grade/compare A/B model audit reports |
| `bench [--json] [--out <f>]` | Measure metadata/body tokens, hook payloads/latency, router F1, find & prune |
| `doctor [dir] [--tokens] [--archive-conflicts]` | Check memory, global installs, cross-plugin metadata tokens & duplicate shadowing |
| `verify` | Run `scripts/verify.mjs` |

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
