---
name: integrations-and-webhooks-mastery
description: "Production patterns for third-party APIs, payment gateways (Stripe/Razorpay), webhooks, ERP/CRM syncs, OAuth token lifecycles, HMAC signature verification, anti-replay, and reconciliation jobs."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-backend-engineer, application-security-bible, system-design-patterns]
---

# Integrations, Payments & Webhooks Mastery

Third-party APIs and webhooks fail silently, arrive out of order, retry unpredictably, and rate-limit aggressively. Never assume a client browser callback (`onSuccess`) is truth — **server-verified webhooks + periodic reconciliation are truth**.

## 1. Webhook Receiver Security & Reliability

1. **Verify Cryptographic Signatures on Raw Body**: Compute HMAC using the exact **raw request buffer** (`express.raw()`) BEFORE JSON parsing, using constant-time comparison (`crypto.timingSafeEqual`). Reject unsigned or tampered payloads with `401`.
2. **Replay Window Check**: Verify signature timestamp is within tolerance (e.g. `<= 5 minutes`) to prevent replay attacks.
3. **Acknowledge Fast (`200/202` in <2s) & Process Async**: Persist raw verified event into DB (`webhook_events` keyed by unique `provider_event_id`) and process asynchronously via queue/worker — never run slow PDF/email generation inline before returning `200` (causes provider timeouts & retry storms).
4. **Handle Out-of-Order & Duplicate Delivery**:
   - Store `UNIQUE(provider, provider_event_id)` to ignore duplicates cleanly.
   - Guard state transitions (`payment.captured` arriving before `order.created`, or `refunded` before `paid`) using explicit state machines or timestamp/version ordering.

## 2. Payment & Financial Ledger Integrity

- **Never Trust Client Prices or Payment Status**: Compute line totals, taxes, and discounts strictly server-side; confirm payment completion ONLY via verified webhook or direct server-to-server provider lookup.
- **Two-Layer Defense — Webhook + Reconciliation Poller**: Webhooks occasionally drop during outages. Run a scheduled reconciliation sweep querying pending transactions older than N minutes directly against the provider API and reconciling against your ledger.
- **Double-Entry / Append-Only Ledger**: Store immutable credit/debit ledger rows instead of blindly overwriting `balance` integers.

## 3. Outbound Third-Party APIs & OAuth Hygiene

- **Explicit Timeouts Everywhere**: Separate connect timeout (`2–3s`) and request timeout (`5–15s`).
- **Rate-Limit Respect**: Honor `Retry-After` / `429` headers with jittered exponential backoff and concurrency caps (`p-limit` / token bucket).
- **Single-Flight OAuth Refresh Lock**: When multiple concurrent requests hit an expired access token, use a distributed mutex or single-flight promise so only ONE refresh call runs (providers often invalidate old refresh tokens immediately on use!).
- **Circuit Break + Graceful Fallback**: If an optional CRM/analytics webhook is down, enqueue to outbox/DLQ instead of breaking user checkout.
