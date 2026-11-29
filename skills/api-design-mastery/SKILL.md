---
name: api-design-mastery
description: "Deep technical reference for REST, GraphQL, gRPC, Webhooks, and real-time SSE/WebSockets: resource modeling, idempotency, cursor pagination, RFC 9457 errors, versioning, rate limiting, OpenAPI contracts, and breaking-change safety."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-backend-engineer, senior-security-engineer]
---

# API Design Mastery

An API is a long-term promise to every consumer. Under **Hyrum's Law**, once an API has users, every observable behavior — field order, error phrasing, timing, default limits — becomes a dependency. Design contracts deliberately **before** writing handlers.

## 1. Choosing the Right Protocol

| Protocol | Best For | Avoid When | Key Contract Rule |
|---|---|---|---|
| **REST (HTTP/JSON)** | Public/partner APIs, mobile/web CRUD, cacheable reads | Ultra-low-latency internal RPC or complex graph querying | Resource nouns + standard HTTP verbs + status semantics |
| **GraphQL** | Diverse clients with deeply nested/varying projections | Simple CRUD, heavy file uploads, unauthenticated public endpoints | Dataloaders mandatory (no N+1); depth/cost query caps |
| **gRPC / Protobuf** | Internal microservice RPC, streaming, strict typed schemas | Direct browser clients without proxy | Never reuse or renumber protobuf field tags |
| **Webhooks** | Async server-to-server notifications | Synchronous UI confirmation | HMAC-SHA256 signatures (`X-Signature` + timestamp anti-replay) + exponential backoff |
| **SSE / WebSockets** | Live dashboards, streaming AI tokens, chat | Standard request/response | Prefer SSE for one-way server push; enforce auth & heartbeat timeouts |

## 2. REST Contract Standards

- **Collections & Actions**: Plural resource nouns (`/v1/orders`, `/v1/orders/{id}/items`). When a pure state transition doesn't fit CRUD cleanly, model an explicit sub-resource or action endpoint (`POST /v1/orders/{id}/cancel`) with idempotency.
- **Status Codes**: `200` (read/update), `201` + `Location` (created), `202` (async accepted with status URL), `204` (delete/empty success), `400` (malformed syntax), `401` (unauthenticated), `403` (forbidden), `404` (missing/hidden), `409` (state/uniqueness conflict), `412` (failed `If-Match` precondition), `422` (semantic validation failure), `429` + `Retry-After` (throttled), `503` (upstream/overload). Never return `200` with `{ "error": ... }`.
- **RFC 9457 Error Payload**: Return stable machine-readable `code`, human `message`, field `details[]`, and `requestId` (`x-correlation-id`). Never leak SQL strings or stack traces.
- **Idempotency Keys**: Require `Idempotency-Key` header on all state-mutating POSTs involving payments, orders, or webhooks. Store `(key, requestHash, responseBody, statusCode)` atomically; reject payload mismatch on reused key with `422`/`409`.
- **Pagination**: Default to **keyset / cursor pagination** (`?cursor=...&limit=50`) with a hard `maxLimit` cap (e.g. `100`). Avoid `OFFSET` on large/live tables (drifts on inserts and scans O(N)).
- **Optimistic Concurrency**: Return `ETag` (or `version`) on reads and require `If-Match` on `PUT`/`PATCH` to prevent lost updates.
- **Deprecation & Evolution**: Prefer additive backward-compatible fields. Never repurpose fields or tighten validation on existing versions without a new major version (`/v2/`). Emit `Deprecation` and `Sunset` response headers plus version telemetry before retiring old routes.
- **Rate Limiting**: Return `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers; enforce stricter limits on auth, search, and expensive exports.

## 3. Contract-First Testing

1. Author OpenAPI 3.1 / Protobuf / GraphQL schema first.
2. Run automated breaking-change diffing (`oasdiff` / `buf breaking`) in CI on every PR.
3. Validate request/response schemas at runtime boundaries (`zod`, `ajv`, `pydantic`).
4. Run consumer-driven contract tests (`Pact`) between internal producers and consumers.
