---
name: git-workflow
description: "Production git workflow: branch naming, conventional commits, green checkpoints before risky edits, parallel-agent git worktrees, git bisect regression hunting, --force-with-lease, secret-leak recovery, semantic versioning, and PR quality."
version: 2.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [incremental-implementation, verify-before-done, ci-cd-pipeline]
---

# Git Workflow & Version Control Discipline

Clean git history is an engineering safety net. Every commit should build, pass tests, and represent one coherent change so `git bisect` and instant rollbacks remain effortless.

## 1. Branching & Worktree Discipline

```
feat/short-description       — New feature
fix/short-description        — Bug fix
refactor/short-description   — Structural improvement (zero behavior change)
docs/short-description       — Documentation only
chore/short-description      — Tooling / dependency bumps
```

- **Green Checkpoints Before Risky Edits**: Always ensure tests pass and create a clean commit BEFORE large refactors (`anti-drift-and-skill-lock`), so reverting a broken experiment takes one command (`git restore` / `git reset --hard <green_sha>`).
- **Parallel Agents Use Isolated Worktrees**: Never let two parallel writers mutate the same working directory concurrently. Create isolated worktrees:
  ```bash
  git worktree add ../wt-feature-auth -b feat/auth main
  # After verification & merge:
  git worktree remove ../wt-feature-auth
  ```

## 2. Conventional Commits & Semantic Versioning

```text
type(scope): concise imperative summary (<=72 chars)

[Optional body explaining WHY the change was made, not line-by-line WHAT]

[Optional footer: BREAKING CHANGE: ..., Closes #123]
```

Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `ci`, `build`, `chore`, `revert`.

| SemVer Bump | Trigger | Example |
|---|---|---|
| **MAJOR** (`2.0.0`) | Breaking public API / CLI / config change | Removing an endpoint or renaming a required CLI flag |
| **MINOR** (`1.1.0`) | Backward-compatible new capability | Adding a new skill, optional flag, or endpoint |
| **PATCH** (`1.0.1`) | Backward-compatible bug fix / doc fix | Fixing regex bug or hook path handling |

## 3. Advanced Git Safety & Forensics

- **Regression Hunting (`git bisect`)**: When a bug appeared in the last 50 commits, never guess — run `git bisect start HEAD <last_known_good_sha>` with an automated test command (`git bisect run npm test`) to isolate the exact offending commit in `O(log N)` steps.
- **Safer Force Push**: Never use bare `git push --force` on shared branches. Use `git push --force-with-lease` ONLY on personal feature branches after interactive rebase, never on `main`/`master`.
- **Line Endings Hygiene (`.gitattributes`)**: Always commit `.gitattributes` enforcing `*.sh text eol=lf` so shell scripts committed on Windows run cleanly on Linux/macOS CI.
- **Secret Leak Incident Protocol**: If a real secret is ever committed:
  1. **Revoke & rotate the credential immediately** (treat as compromised forever even after rewriting history).
  2. Purge from history using `git filter-repo` (never rely on a simple follow-up `git rm` commit, which leaves the secret in git history!).
  3. Add the pattern to `.gitignore` and enable push-protection secret scanning.

## 4. Pull Request Template

```markdown
## What & Why
[1-2 sentences linking issue/spec and explaining intent]

## Verification Evidence
- Command run: `[exact test/build/verify command]`
- Result: `[exact pass count / output]`

## Risks & Rollback
- [Any migration notes, feature flags, or rollback steps]
```

## Pairing

Combine with: `ci-cd-pipeline`, `incremental-implementation`, `shipping-protocol`, `anti-drift-and-skill-lock`.
