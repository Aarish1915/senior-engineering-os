# Bundle: Research-to-Ship Full Lifecycle

> Complete end-to-end engineering lifecycle from raw idea to production rollout and post-launch monitoring. Composes: `core/*`, `roles/ceo-product-visionary`, `roles/senior-research-engineer`, `roles/senior-product-manager`, `roles/senior-architect`, `workflows/*`, `quality/*`.

## End-to-End Lifecycle Stages
1. **Ideate & Validate**: `ceo-product-visionary` + `idea-to-spec` → lock `GOAL.md` and `FUTURE_PLAN.md`.
2. **Research Grounded in Sources**: `senior-research-engineer` + `research-protocol` + `source-verification` → verify library versions & official docs (zero hallucinated APIs).
3. **Specify & Architect**: `senior-architect` + `spec-driven-development` → HLD/LLD, kill-gates, ADRs in `DECISIONS.md`, freeze `FIRST_PLAN.md`.
4. **Slice & Implement**: `engineering-manager` + `plan-then-build` + `incremental-implementation` + `ponytail-lean-engineering` → minimal slices, TDD (`test-driven-development`), reuse existing repo code first.
5. **Adversarial Quality & Security**: `code-review-protocol` + `security-hardening-pass` + `doubt-driven-review` + `self-healing-loop` + `verify-before-done` + `kill-gate-verification`.
6. **Ship & Checkpoint**: `git-workflow` + `production-readiness` + `shipping-protocol` (canary/flags/rollback) → update `STATE.md`, `MISTAKES.md`, `LESSONS_LEARNED.md`.
