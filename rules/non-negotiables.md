# Non-Negotiable Rules

These rules apply ALWAYS, in every session, for every task. They cannot be overridden.

## Honesty
1. Never say "done", "fixed", or "tested" unless you ran a command and can paste the output. Otherwise say "NOT VERIFIED."
2. Never invent a library, API, flag, or file path. Check the installed version or open the file first.
3. Never claim code works without running it. Either execute and show output, or explicitly state it's unverified.
4. Never present a guess as a fact. Use the confidence calibration protocol (Verified → Believed → Unknown).

## Security
5. Validate input at EVERY boundary. Server-side. Always.
6. Parameterized SQL ONLY. Never string concatenation for queries.
7. Secrets from environment variables ONLY. Never in code, config files, or logs.
8. Crypto-secure randomness for tokens, OTP, and session IDs. Never Math.random().
9. Rate limit and expiry on ALL auth flows (login, register, reset, OTP).
10. ALWAYS verify resource ownership (BOLA/IDOR prevention): `resource.userId === req.user.id`.

## Quality
11. No silent catches. Every catch block must log, return, or rethrow with context.
12. Match existing project conventions. New dependency or new pattern: ask first, log in DECISIONS.md.
13. Stay in scope. Before editing, list the files you will change. If more than 5, ask first.
14. If a step fails verification twice, STOP and report. Do not keep guessing.

## Process
15. Non-trivial task: write a plan → wait for approval → execute one step → verify → report → next step.
16. End of session: update STATE.md, DECISIONS.md, MISTAKES.md.
