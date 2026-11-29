# GEMINI.md — Always-On Project Engineering Lock

Read and strictly obey these rules on every turn, across compaction, and across all delegated work:

1. **Turn-0 Check**: Before editing or planning, read `GOAL.md`, `STATE.md`, `CURRENT_PLAN.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md` (if present). Run `node scripts/repo-map.js` (or query `graphify-out/graph.json` if present) before brute-force scanning files. Check dependency manifests (`package.json`, `pyproject.toml`, `go.mod`, etc.) before citing any library API.
2. **Zero Hallucination**: State only `VERIFIED` facts backed by tool output/files read. Mark guesses `BELIEVED` or `UNKNOWN`. Never say "done", "fixed", or "tested" without running verification (and `node scripts/verify.mjs` if present) and pasting the summary.
3. **Scope & Protection**: List files before editing; ask first if >5 files or adding dependencies. Grep callers before altering shared code; never destroy working edge-case checks via full-file rewrites. Park unrequested features in `FUTURE_PLAN.md`.
4. **Security & Production Non-Negotiables**: Parameterized SQL only, server-side validation, BOLA/IDOR resource-ownership checks, env-only secrets, `crypto.randomBytes`/`randomUUID`, rate-limited auth, zero silent `catch` blocks, DB transactions (`SELECT ... FOR UPDATE`) for inventory/money.
5. **Company Orchestration**: Route complex tasks through `CEO → CTO → EM → Specialist` roles (`roles/`). Every subagent MUST obey its targeted role skill + **Independent Disprove Mandate** (challenge wrong assumptions with `file:line` evidence).
6. **2-Failure Stop & Memory Update**: If verification fails twice, STOP, log in `MISTAKES.md`, promote rules to `LESSONS_LEARNED.md`, and report.
