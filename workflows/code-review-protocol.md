---
name: code-review-protocol
description: "5-axis code review: correctness, readability, architecture, security, performance. Systematic review that catches real issues."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Code Review Protocol

## The 5 Review Axes

### 1. Correctness
- Does the code do what it's supposed to do?
- Are edge cases handled?
- Are error paths handled?
- Does it match the spec/requirements?

### 2. Readability
- Can a new team member understand this in 5 minutes?
- Are names descriptive and consistent?
- Is the logic clear without comments? (Comments explain WHY, not WHAT)
- Is complexity necessary?

### 3. Architecture
- Does it follow existing patterns?
- Is the abstraction level right? (Not too abstract, not too concrete)
- Are boundaries clean? (Single responsibility)
- Will this be easy to change later?

### 4. Security
- Input validated?
- SQL parameterized?
- Auth/authz checked?
- Secrets safe?
- Error messages safe? (No internal details leaked)

### 5. Performance
- N+1 queries?
- Unbounded operations?
- Missing indexes for new queries?
- Unnecessary work?

## Severity Classification
- **Critical**: Must fix. Bug, security issue, data loss risk.
- **Major**: Should fix. Architecture problem, maintainability issue.
- **Minor**: Nice to fix. Style, naming, minor optimization.
- **Suggestion**: Consider for future. Alternative approach, improvement idea.

## Review Output
```
## Code Review: [PR/Change Description]

### Critical
- [File:Line] [Issue description] → [Suggested fix]

### Major
- [File:Line] [Issue] → [Suggestion]

### Minor
- [File:Line] [Issue]

### Positive
- [What's well done — always include at least one]
```

## Integration
Pairs with: `verify-before-done`, `security-hardening-pass`, `structured-thinking`.
