# Frequently Asked Questions

### 1. Do I need to paste all 75 skills into Gemini Hydrogen or ChatGPT?
No. Pasting the entire library into one chat consumes excessive context. Use `platform-configs/gemini-hydrogen/system-prompt.md` for interactive sessions, or build a focused bundle with `node bin/cli.js bundle company-full-team --compact --out prompt.md` or `--full`.

### 2. How do I stop long chats from drifting away from rules?
Run `node bin/cli.js init` so `GOAL.md`, `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md` live on disk inside your repo. For Antigravity (`antigravity` or `antigravity-global`) and Claude Code (`claude`), lifecycle hooks re-anchor the compact skill lock automatically every 5 turns (`SENIOR_REANCHOR_TURNS`). In prompt-only chat tools, paste `AGENTS.md` + `STATE.md` again whenever starting a new phase.

### 3. Why separate `FIRST_PLAN.md`, `CURRENT_PLAN.md`, and `FUTURE_PLAN.md`?
Models frequently suffer scope creep (adding unrequested features mid-refactor) or overwrite the original plan when requirements shift. Separating the frozen baseline (`FIRST_PLAN.md`), active slice (`CURRENT_PLAN.md`), and backlog (`FUTURE_PLAN.md`) prevents both.

### 4. How do I force an agent to behave like a full engineering team instead of rushing code?
For greenfield or ambiguous projects, use `bundles/company-full-team.md` (CEO -> CTO -> Engineering Manager -> Role-Locked Specialists -> Independent Verification). For auditing an existing codebase, use `bundles/brownfield-company-audit.md` alongside `node bin/cli.js scan .`.

### 5. What does `node bin/cli.js map` do without LLM tokens?
`scripts/repo-map.js` parses local source files as passive text and extracts exported functions/classes, HTTP routes, SQL tables, Prisma models, and present memory files inside a default `2400`-character budget (`SENIOR_MAP_CHARS`) with zero LLM token usage.
