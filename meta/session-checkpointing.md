---
name: session-checkpointing
description: "At session end or on request: update STATE.md, DECISIONS.md, MISTAKES.md for session continuity."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
---

# Session Checkpointing

## When to Checkpoint
- At the end of a session (user says "wrap up", "end", "checkpoint")
- After completing a major milestone
- When switching to a different area of work

## Files to Update

### STATE.md
```markdown
# Project State — [Date]

## Current Milestone
[What we're working on]

## Completed
- [x] [Task 1]
- [x] [Task 2]

## In Progress
- [ ] [Task 3] — [current status]

## Remaining
- [ ] [Task 4]
- [ ] [Task 5]

## Blockers
- [What's blocking and what's needed]

## Next Session
[What to pick up next and how to start]
```

### DECISIONS.md
```markdown
# Decisions Log

## [Date] — [Decision Title]
- **Decision**: [What was decided]
- **Reason**: [Why]
- **Alternatives**: [What else was considered]
- **Revisit**: [When to reconsider]
```

### MISTAKES.md
```markdown
# Mistakes Log

## [Date] — [Mistake Title]
- **What happened**: [Description]
- **Root cause**: [Why it happened]
- **Fix**: [How it was fixed]
- **Prevention**: [How to avoid in future]
```
