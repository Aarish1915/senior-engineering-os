# Coding Standards (Always-On)

Universal engineering standards that apply across every language and framework unless an existing project convention explicitly supersedes them (match existing conventions first; never mix two styles in one repo).

## Clarity & Modularity
1. **Small, single-purpose functions**: Shallow nesting with early returns over deeply nested `if/else` pyramids.
2. **Zero duplicated logic**: Extract one shared helper or data-driven table/loop when two blocks share the same logic.
3. **Uniform variant handling**: Prefer lookup tables, maps, or polymorphic dispatch over sprawling `if/elif/switch` special cases.
4. **Reuse before writing**: Check existing repo helpers, standard library, and installed dependencies before creating new utilities.
5. **Descriptive names**: Names reveal domain intent (`calculateOrderTax` not `processData`). Avoid cryptic 1-letter names outside short loop indices.

## Comments & Documentation
6. **Comment *why*, not *what***: Code shows what happens; comments explain non-obvious invariants, edge cases, external constraints, or `shortcut: <limit>, <upgrade trigger>`.
7. **Preserve existing comments**: Never delete comments or docstrings unrelated to your change unless they contradict verified code and you are updating that exact block.
8. **Docstrings on public interfaces**: Concise summary of contract, units, and failure modes on exported functions/classes.

## Safety & Hygiene
9. **Validate at every trust boundary**: Never pass raw user/external input into SQL, shell commands, HTML sinks, file paths, or dynamic lookups.
10. **No silent errors & no debug noise**: Structured JSON logger over stray `console.log`/`print` in production paths. Every failure logs/returns/rethrows cleanly.
11. **Clean workspace**: No dead commented-out blocks, unused imports, orphan temp files, or committed `.env`/credentials.
12. **Type safety**: Enable strict compiler checks (`strict: true`, type hints); prefer `unknown` + type guards over `any`.
