---
name: production-readiness
description: "Is this actually ready for real users? Covers observability, error handling, rate limiting, graceful degradation, documentation, monitoring, and runbooks."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Production Readiness Checklist

Before shipping to production, every item must be addressed (pass, not applicable, or explicitly accepted risk).

## Observability
- [ ] Structured JSON logging with correlation IDs
- [ ] Key metrics exposed (request rate, error rate, latency percentiles)
- [ ] Distributed tracing configured (OpenTelemetry or equivalent)
- [ ] Health check endpoints (liveness + readiness)
- [ ] Log levels appropriate (no debug logging in production)

## Error Handling
- [ ] Centralized error handler (no unhandled rejections/exceptions)
- [ ] Error responses are structured, machine-readable, and safe (no stack traces to clients)
- [ ] All error paths log with context
- [ ] Custom AppError class with stable error codes

## Rate Limiting & Abuse Prevention
- [ ] Rate limiting on all public endpoints
- [ ] Strict rate limiting on auth endpoints (login, register, reset, OTP)
- [ ] Request size limits configured
- [ ] Timeout set on every external call

## Graceful Degradation
- [ ] What happens when the database is slow? (timeout, fallback)
- [ ] What happens when a third-party API is down? (circuit breaker, cached response)
- [ ] What happens when the cache is unavailable? (bypass, degrade)
- [ ] What happens when the queue is full? (backpressure, reject with 503)

## Database
- [ ] Indexes exist for all query patterns (verified with EXPLAIN)
- [ ] Connection pooling configured and sized appropriately
- [ ] Automated backups with tested restore procedure
- [ ] Migrations tested on production-sized data

## Security
- [ ] Security hardening pass completed (see `security-hardening-pass`)
- [ ] Dependency audit clean
- [ ] Security headers configured

## Performance
- [ ] Load tested at expected peak traffic
- [ ] No N+1 queries (verified with query logging)
- [ ] No unbounded queries (pagination, LIMIT)
- [ ] Response times meet SLO targets

## Documentation
- [ ] API documentation up to date (OpenAPI/Swagger)
- [ ] Runbook: how to deploy, rollback, restart, debug
- [ ] Architecture decision records for key choices
- [ ] On-call playbook for common failure scenarios

## Deployment
- [ ] CI/CD pipeline: lint → test → build → scan → deploy
- [ ] Rollback procedure tested
- [ ] Feature flags for risky changes
- [ ] Monitoring dashboards configured
- [ ] Alerts set for key SLIs (error rate, latency, saturation)

## Integration
Pairs with: `security-hardening-pass`, `verify-before-done`, `shipping-protocol`, `senior-devops-sre`.
