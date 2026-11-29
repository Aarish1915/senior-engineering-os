# LESSONS_LEARNED.md — Permanent Project Guardrails

> Distilled, high-signal rules promoted from `MISTAKES.md`. Read at Turn 0 so no model repeats an old mistake. Keep under 60 lines.

## Permanent ALWAYS / NEVER Rules
1. **ALWAYS** grep every caller across code and tests before renaming or changing a shared function/endpoint.
2. **ALWAYS** check installed dependency versions in the manifest before writing framework code.
3. **NEVER** declare a slice complete without pasting the verification command output.
4. *(Add project-specific rules promoted from `MISTAKES.md` below)*
