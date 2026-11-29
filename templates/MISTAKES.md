# MISTAKES.md — Defect & Wrong-Turn Log (Append-Only)

> Never hide errors or rejected fixes. Log every bug, failed hypothesis, or drift incident immediately, then promote recurring patterns into `LESSONS_LEARNED.md`.

| Date | What Went Wrong / Symptom | Root Cause | Fix Applied | Prevention Guard |
|---|---|---|---|---|
| YYYY-MM-DD | [Example: Changed API payload and broke 2 callers] | [Edited file without grepping callers] | [Updated callers + added contract test] | [Always grep all callers before editing exports] |
