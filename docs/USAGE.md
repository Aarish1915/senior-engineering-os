# Usage Guide (Daily Workflows)

## 1. Starting a Brand New Project ("Company Mode")
1. Run `senior-skills init && senior-skills install --platform all` inside the empty repo.
2. Tell the AI:
   > *"Read `AGENTS.md` and run Company Mode (`bundles/company-full-team.md`). Act sequentially as CEO (`GOAL.md`), CTO & Architect (`FIRST_PLAN.md`, `DECISIONS.md`), and Engineering Manager (`CURRENT_PLAN.md`). Wait for my approval before building."*
3. Keep features disciplined: every unrequested idea goes into `FUTURE_PLAN.md`, not today's code.

## 2. Auditing & Fixing an Existing Project (Brownfield Mode)
1. Run `senior-skills init` and run the three zero-LLM Turn-0 scanners (`<2s`, `0` LLM tokens):
   ```bash
   node scripts/repo-map.js
   node scripts/repo-audit-scanner.js
   node scripts/memory-sync.js
   ```
2. Tell the AI:
   > *"Run `workflows/brownfield-company-audit.md`. Use the repo map and pre-scan hits above, inspect all 8 specialist lanes (Architecture, Backend, DB, Security, Frontend/UI-UX, QA, DevOps, Lean), give `file:line` findings ranked P0–P3, write slices to `CURRENT_PLAN.md`, and wait for approval before fixing P0s."*
3. If spawning subagents, require the **Role Brief Contract** (`meta/company-orchestration-and-subagent-lock.md`) so every worker applies its exact specialist skill and challenges wrong assumptions.

## 3. Keeping Long Chats Fast & Anti-Drift
- Run `node scripts/repo-map.js` and `node scripts/memory-sync.js` instead of letting the agent blindly read 30 files.
- If `graphify` is installed, query `graphify-out/graph.json` first (`meta/fast-repo-intelligence.md`).
- When a conversation hits ~15–25 turns or finishes a milestone:
  > *"Checkpoint `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, `MISTAKES.md`, and `LESSONS_LEARNED.md`, and run `node scripts/memory-sync.js --write`."*
  Then start a fresh session — the new session resumes cleanly in <1,000 tokens with zero context rot.

## 4. Exporting Compact or Custom Prompts for Gemini Hydrogen / ChatGPT
```bash
# Compact <=2,600-char lock + bundle for tight instruction limits
node bin/cli.js bundle company-full-team --compact

# Compose specific roles into one focused prompt
node bin/cli.js bundle --skills senior-backend-engineer,senior-security-engineer --out backend-sec.md

# Full self-contained prompt with Anti-Hallucination + Turn-0 Gate embedded
node bin/cli.js bundle full-stack-developer --full --out fullstack-prompt.md
```

## 5. Benchmarking Models A/B (`evals/`)
Test whether skills measurably improve Gemini Hydrogen, Claude, or GPT on `evals/fixtures/broken-shop-api/` using `evals/prompts.md`:
```bash
node bin/cli.js eval
node bin/cli.js eval --report baseline-output.md
node bin/cli.js eval --report skilled-output.md
node bin/cli.js eval --compare baseline-output.md skilled-output.md
```

## 6. Auto-Routing, Fast Search, Log Pruning & Graduated Gates (`v5.0`)
- Prompts automatically route across `TRIVIAL`, `CONCEPTUAL_QA`, `ANALYTICS`, `META_RESEARCH`, `SIMPLE`, `TARGETED`, `FULL_STACK`, `COMPANY`, `INCIDENT`, and `BROWNFIELD_AUDIT` tiers (`node bin/cli.js route "<prompt>"`).
- Locate exact definitions and callers in `<=300` tokens: `node bin/cli.js find "evaluateStopGate"`.
- Compact noisy failing test/server logs with redaction: `npm test 2>&1 | node bin/cli.js prune`.
- Run incremental security/hygiene scan on modified files only: `node bin/cli.js scan --changed`.
- Audit cross-plugin metadata token overhead: `node bin/cli.js doctor --tokens`.
- `PreToolUse` blocks `.env`/secret writes and unread `>40`-line full-file overwrites (`SENIOR_STRICT_GATES=all` enforces strict read-before-any-edit; `SENIOR_STRICT_GATES=0` disables blocking). `PostToolUse` checks `.json`/`.js`/`.mjs` syntax automatically and ignores out-of-workspace scratch files.
