# Production Readiness Rules (Learned from Experience)

## Concurrency & Race Conditions
- Use database-level constraints (ACID transactions, `SELECT ... FOR UPDATE`, or Prisma Interactive Transactions) for inventory, balances, and anything involving money.
- Never rely on application-level checks alone for concurrent operations.

## Idempotency
- All state-mutating webhooks and payment endpoints must be idempotent.
- Use `idempotencyKey` tracking to handle retries safely.

## Observability
- Structured JSON logging (pino/winston/structlog), not console.log.
- Inject `x-correlation-id` at the edge, propagate through all services.

## Error Handling
- Centralized error handler with custom AppError class.
- Never leak stack traces to clients.
- Return sanitized, standardized JSON error responses.

## Security Lessons
- Always verify authenticated user owns the resource (BOLA/IDOR).
- Configure strict security headers (X-Frame-Options, XCTO, CSP).
- Do NOT apply SRI hashes to dynamic third-party scripts (Razorpay, Stripe, GA).
- Sanitize WYSIWYG/rich text HTML on the server (isomorphic-dompurify) before saving.
- Configure authenticated DAST scans in CI — unauthenticated scans miss admin routes.

## Network & Performance
- Never send PII in GET request URLs.
- Use Promise.all for independent API calls, not sequential waterfall.
- Monitor TTFB — high TTFB means slow backend.

## Edge Cases to Always Test
- Offline / slow 3G network behavior
- Token expiration (silent refresh or redirect, not 500)
- XSS via user input (sanitize on both frontend and backend)
