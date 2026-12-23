---
name: error-discipline
description: "No silent catches; return/log structured errors with honest failure reporting and safe degradation."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination]
---

# Error Discipline

> Extended patterns & HTTP status reference: `references/error-discipline.md`.

## 1. Three Laws
1. **No Silent Failures**: Empty `catch {}`, `except: pass`, or ignored promise rejections are prohibited. Every failure path logs, returns, or rethrows structured context (only explicit fail-open hooks/caches may degrade, with a comment explaining *why*).
2. **Never Leak Internals**: Return sanitized client JSON (`code`, `message`, `requestId` / RFC 9457 `problem+json`); keep stack traces, SQL errors, and secrets strictly in server logs.
3. **Fail Loud at Boundaries**: Validate env vars at startup, validate inputs at HTTP/CLI/queue boundaries, and use typed/classified errors (`AppError`) for operational vs programmer faults.

## 2. Code Checklist
- [ ] Async paths wrapped with timeouts, retries (idempotent only + jitter), and bounded fallbacks.
- [ ] Correct HTTP status codes: `400` validation, `401` unauth, `403` forbidden/BOLA, `404` missing, `409` conflict/duplicate, `422` semantic, `429` rate limit, `500` unexpected, `503` degraded dep.
- [ ] Correlation ID (`x-correlation-id`) preserved in logs and downstream calls.

## 3. AI Self-Discipline on Errors
- Never hide or work around a failing command/test silently.
- After **2 failed fix attempts** on the same root cause, STOP, log in `MISTAKES.md`, and report exact stderr.
- Never delete assertions or weaken tests to turn red checks green.
