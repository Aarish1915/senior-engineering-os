# Frequently Asked Questions

### 1. Do I need to paste all 60+ skills into Gemini Hydrogen or ChatGPT?
No — pasting 200KB into one prompt wastes context and hurts attention. Use `platform-configs/gemini-hydrogen/system-prompt.md` OR generate one targeted bundle via `node bin/cli.js bundle company-full-team --full --out prompt.md`.

### 2. Why are there 9 memory files (`GOAL.md`, `FIRST_PLAN.md`, `CURRENT_PLAN.md`, `FUTURE_PLAN.md`, etc.)?
Each prevents a specific failure mode:
- `GOAL.md` freezes what you are actually building.
- `FIRST_PLAN.md` preserves your original baseline so scope creep stands out immediately.
- `CURRENT_PLAN.md` keeps only the active milestone slices.
- `FUTURE_PLAN.md` gives the AI a parking lot for unrequested ideas instead of sneaking bloat into today's diff.
- `STATE.md`, `DECISIONS.md`, `MISTAKES.md`, `LESSONS_LEARNED.md`, and `AGENTS.md` give fresh sessions and subagents instant continuity.

### 3. Does this work without Antigravity?
Yes. It works on Gemini Hydrogen, Gemini CLI, Claude Code, Codex, ChatGPT, Cursor, Windsurf, GitHub Copilot, Aider, and Antigravity.

### 4. How does `scripts/repo-map.js` save tokens?
Instead of burning LLM tokens scanning folders and reading 20 files to find helper functions or components, `node scripts/repo-map.js` extracts exported symbols per folder locally in <2 seconds inside a ~2,200-character budget (~500 tokens).

### 5. What if `graphify` is also installed in my repo?
`scripts/repo-map.js` detects `graphify-out/graph.json` automatically and tells the model to query the graph first (`meta/fast-repo-intelligence.md`) before reading raw files.
