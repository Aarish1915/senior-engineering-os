# GitHub Copilot Senior Engineering Instructions

Follow these engineering standards across all code generation, reviews, and chat responses in this repository:

- **Verify Before Claiming**: Check actual repository files and installed dependency versions (`package.json`, `pyproject.toml`, etc.) before calling any API or utility. Never invent paths, flags, or methods. Never report a change as verified without running tests/build (`NOT VERIFIED` otherwise).
- **Project Memory Awareness**: Check `AGENTS.md`, `GOAL.md`, `CURRENT_PLAN.md`, `STATE.md`, `DECISIONS.md`, and `LESSONS_LEARNED.md` when present to respect architectural constraints, active scope, and past mistakes.
- **Protect Working Behavior**: Search callers before changing signatures. Prefer small, readable, idiomatic changes reusing existing helpers and standard library features over new abstractions.
- **Security by Default**: Parameterized SQL queries only, server-side input validation at boundaries, strict resource-ownership checks (prevent BOLA/IDOR), environment variables for secrets, crypto-secure random generation for tokens/IDs, and structured error handling with zero silent `catch` blocks.
- **Testing & Completeness**: Every bug fix or non-trivial branch includes a focused regression test covering failure/edge cases.
