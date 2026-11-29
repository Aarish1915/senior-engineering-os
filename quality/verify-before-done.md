---
name: verify-before-done
description: "Cannot claim 'finished' without passing all gates: build → type check → lint → test → security scan → diff review. The final quality checkpoint before reporting any task as complete."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Verify Before Done

Before saying any coding task is finished, fixed, working, or tested — run this checklist. No exceptions.

## The 6 Verification Phases

### Phase 1: Build
```bash
npm run build  # or pnpm build, cargo build, go build, etc.
```
If build fails, STOP and fix before continuing. Never report "done" with a broken build.

### Phase 2: Type Check
```bash
npx tsc --noEmit          # TypeScript
pyright .                  # Python
```
Report all type errors. Fix critical ones before proceeding.

### Phase 3: Lint
```bash
npm run lint              # ESLint
ruff check .              # Python
```
Fix all errors. Warnings should be reviewed (fix or justify).

### Phase 4: Test Suite
```bash
npm test -- --coverage    # JavaScript/TypeScript
pytest --cov              # Python
cargo test                # Rust
```
Report: Total tests, Passed, Failed, Coverage %. All tests must pass.

### Phase 5: Security Scan
```bash
# Check for hardcoded secrets
grep -rn "sk-\|api_key\|password\s*=" --include="*.ts" --include="*.js" src/

# Check for console.log in production code
grep -rn "console.log" --include="*.ts" --include="*.tsx" src/

# Dependency audit
npm audit
```

### Phase 6: Diff Review
```bash
git diff --stat
git diff
```
Review every changed line. Ask: Does this change make sense? Is anything missing? Is anything unintended?

## Verification Report Format
```
## Verification Results
- Build: ✅ PASS / ❌ FAIL
- Types: ✅ PASS / ❌ FAIL (N errors)
- Lint: ✅ PASS / ❌ FAIL (N warnings)
- Tests: ✅ PASS / ❌ FAIL (X passed, Y failed, Z% coverage)
- Security: ✅ PASS / ⚠️ N findings
- Diff: ✅ Reviewed / ❌ Not reviewed
```

## Rules
- If ANY phase fails, report the failure. Do not hide it.
- If you cannot run a phase (no test suite, no build script), say "SKIPPED — [reason]"
- Never say "done" or "fixed" without completing this checklist
- Paste the actual terminal output as proof

## Integration
Pairs with: `self-healing-loop` (iterative fixing), `structured-thinking` (Phase 4: Verify), `communication-standards` (reporting format).
