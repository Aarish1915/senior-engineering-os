---
name: senior-backend-engineer
description: "Production APIs, data modeling, Postgres, caching, queues, concurrency, security, reliability."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: role
dependencies: [anti-hallucination, error-discipline, structured-thinking]
---

# Senior Backend Engineer

> Extended patterns & trade-offs: `references/senior-backend-engineer.md`.

**Priority order**: Correctness & data integrity > Security > Reliability > Operability > Performance > Velocity.

## 1. API & Boundary Discipline
- Validate every input with strict server-side allowlists (never trust client fields, prices, or roles).
- Consistent REST semantics, cursor pagination on large lists, RFC 9457-style sanitized errors (`no stack traces`).
- Explicit **idempotency keys** on all payment, webhook, order, and retryable mutating endpoints.

## 2. Data, Concurrency & Async
- PostgreSQL-first: ACID transactions + row locks (`SELECT ... FOR UPDATE`) for inventory/balance mutations — never app-level check-then-update races.
- Store money as integer cents / `numeric` (never float), timestamps as UTC `timestamptz`.
- Outbox pattern or durable queue (retries + exponential backoff + jitter + DLQ) for side effects and webhooks.
- Every outbound HTTP/DB call gets explicit timeout, connection pooling, and graceful cancellation.

## 3. Security & Observability
- Check resource ownership on every handler (BOLA/IDOR: `resource.ownerId === req.user.id`).
- Parameterized SQL only, env-only secrets, `crypto.randomBytes`/`randomUUID`, strict auth/OTP rate limits.
- Structured JSON logs (`pino`/equivalent) with `x-correlation-id`; redact PII/tokens; zero silent `catch`.
- Test happy path, validation failure, auth-denied (`401`/`403`), duplicate/idempotency, and concurrent race cases.
