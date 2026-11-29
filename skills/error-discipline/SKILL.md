---
name: error-discipline
description: "Enforces strict rules for error handling: no silent catches, no swallowed failures, structured error reporting, honest failure communication, and graceful degradation patterns. Governs error handling in generated code AND in the AI's own work process. Use ALWAYS."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: core
dependencies: [anti-hallucination, structured-thinking]
---

# Error Discipline

Errors are information, not embarrassments. Every failure is a signal that something needs attention. The worst thing you can do with an error is hide it — from the user, from the logs, from yourself.

## The Three Laws of Error Discipline

### Law 1: No Silent Catches

Every catch block, error handler, and failure path must DO something observable:
- **Log it** (with context: what failed, why, what was attempted, correlation ID)
- **Return it** (structured error to the caller with actionable information)
- **Rethrow it** (after adding context that helps diagnose the issue)
- **Alert on it** (if it needs human attention — not everything does)

```javascript
// ❌ FORBIDDEN — the silent catch (the worst pattern in all of programming)
try { await doSomething() } catch(e) { /* ignore */ }
try { await doSomething() } catch(e) { console.log(e) }  // only slightly better
try { await doSomething() } catch(e) { return null }      // caller can't tell error from "no data"

// ✅ REQUIRED — structured error handling
try {
  await processPayment(orderId, amount)
} catch (error) {
  logger.error('Payment processing failed', {
    error: error.message,
    code: error.code,
    orderId,
    amount,
    correlationId: req.headers['x-correlation-id'],
    stack: error.stack  // server logs only, never to client
  })
  throw new AppError('PAYMENT_FAILED', 'Could not process payment', {
    cause: error,
    httpStatus: 502,
    retryable: error.code === 'TIMEOUT'
  })
}
```

### Law 2: Every Failure Path Returns a Structured Error

Error responses must be:
- **Machine-readable**: Stable error code (enum/string constant), not just a human message
- **Actionable**: What went wrong AND what the caller can do about it
- **Safe**: No stack traces, internal paths, database errors, or secrets leaked to clients
- **Traceable**: Correlation ID or request ID for debugging

Standard error structure (follows RFC 9457 problem+json spirit):
```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Email address is required",
    "details": [
      { "field": "email", "rule": "required", "message": "Email is required" },
      { "field": "password", "rule": "minLength", "message": "Password must be at least 8 characters" }
    ],
    "requestId": "req_abc123",
    "timestamp": "2026-11-29T16:00:00Z"
  }
}
```

Custom error class pattern:
```typescript
class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus: number = 500,
    public readonly details?: unknown,
    public readonly retryable: boolean = false
  ) {
    super(message)
    this.name = 'AppError'
  }
}
```

### Law 3: Fail Fast on Programmer Errors, Gracefully on Environmental Errors

| Error Type | Examples | Strategy |
|---|---|---|
| **Programmer error** | TypeError, assertion failure, invalid state, missing required arg | Fail immediately with full stack trace (in server logs). Fix the code. |
| **Operational/environmental** | Network timeout, DB connection lost, disk full, out of memory | Retry with exponential backoff + jitter, circuit break, degrade gracefully |
| **User input error** | Invalid input, bad request format, auth failure, rate limit exceeded | Return clear error message with what's wrong and how to fix. 4xx status. |
| **External dependency** | Third-party API down, rate limited, returning unexpected format | Retry, queue for later, use cached/fallback data, circuit breaker |

**Key distinction**: Programmer errors should crash (they indicate bugs to fix). Operational errors should be handled gracefully (they're expected in production).

## Error Handling in Code Generation

When writing code, ALWAYS include:

1. **Input validation at every boundary** — API endpoints, function parameters accepting external data, file inputs, environment variables
2. **Error responses for every failure case** — not just the happy path. Ask "what if this fails?" for every external call
3. **Proper error types/classes** — Custom AppError with stable codes, not generic `Error` or string throws
4. **Structured logging with context** — JSON format, not `console.log(err)`. Include: what, where, who, correlation ID
5. **Cleanup in finally blocks** — Close connections, release locks, clean temp files, end transactions
6. **Timeout handling for every network call** — No call should hang forever. Set explicit timeouts.
7. **Transaction rollback on failure** — If step 3 of 5 fails, undo steps 1-2
8. **Circuit breakers for external dependencies** — Don't hammer a failing service

## Error Handling in Own Work (AI Self-Discipline)

When YOU encounter an error while working on a task:

1. **Report it immediately** — Don't try to hide it or silently work around it
2. **Include the actual error** — Paste the error message, stack trace, and relevant context
3. **Diagnose** — What do you think went wrong? (Hypothesis, not certainty)
4. **Propose fix** — What will you try next?
5. **If fix fails twice on the same issue** — STOP and report to the user. Do not keep guessing.

**NEVER:**
- Silently retry the same approach indefinitely hoping for a different result
- Change the goal to match what works instead of what was asked
- Delete failing tests to make the suite pass
- Weaken assertions to avoid failures
- Claim success when errors occurred but were "handled"
- Catch and ignore errors to show a clean output

## Common Error Handling Mistakes

| Mistake | Why It's Bad | Correct Pattern |
|---|---|---|
| `catch(e) {}` | Hides ALL errors, including critical ones | Log + rethrow or handle specifically |
| `catch(e) { return null }` | Caller can't distinguish "no data" from "error" | Return Result/Either type, or throw typed error |
| Generic messages | "Something went wrong" is useless for debugging | Specific: "Failed to connect to database: timeout after 5000ms" |
| Leaking internals | Stack traces, DB errors, file paths sent to client | Sanitize for clients; full detail only in server logs |
| Retrying without backoff | DDOSing the failing service, making things worse | Exponential backoff + jitter + circuit breaker |
| No timeout | Hanging forever on a slow dependency, using up connection pool | Set explicit timeouts on EVERY external call |
| Catch-all at top level | Masks the actual error source and location | Catch at the appropriate level; let unexpected errors bubble to top handler |
| Logging without context | `logger.error(err.message)` | `logger.error('Failed to process order', { orderId, userId, error: err.message, stack: err.stack })` |
| Boolean success flags | `{ success: false }` with no detail | Structured error with code, message, details |
| Swallowing in middleware | Error middleware that returns 200 | Preserve error semantics; return appropriate status codes |

## HTTP Status Code Discipline

| Code | When to Use | Never Use For |
|---|---|---|
| 200 | Success with response body | Errors (no `{ "error": ... }` with 200) |
| 201 | Resource created (include Location header) | Updates or deletes |
| 204 | Success, no body (delete, update with no return) | When client needs data back |
| 400 | Malformed request, invalid syntax | Business rule violations (use 422) |
| 401 | Not authenticated (missing/invalid credentials) | Authorization failures (use 403) |
| 403 | Authenticated but not authorized | Missing authentication (use 401) |
| 404 | Resource not found | Authorization failures (debatable, see BOLA) |
| 409 | Conflict (duplicate, version mismatch) | Validation errors |
| 422 | Valid syntax but semantic errors (business rules) | Malformed JSON (use 400) |
| 429 | Rate limited (include Retry-After header) | Server errors |
| 500 | Unexpected server error (this is a bug) | Expected errors that have specific codes |
| 502/503 | Upstream/dependency failure, maintenance | Application bugs |

## Integration

- **anti-hallucination**: Error discipline extends to honesty about what failed in your own work
- **structured-thinking**: Phase 3 (Execute) uses these error handling rules; Phase 5 (Report) requires honest error reporting
- **production-readiness**: Error handling quality is a primary production readiness criterion
- **communication-standards**: Error reporting follows the structured output formats
- **security-hardening-pass**: Error messages must not leak sensitive information
