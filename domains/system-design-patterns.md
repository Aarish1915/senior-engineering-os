---
name: system-design-patterns
description: "Architectural and distributed systems patterns reference: modular monoliths, event-driven architecture, CQRS, Sagas, Outbox pattern, Circuit Breakers, Bulkheads, Rate Limiting, Consistent Hashing, and Backpressure."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-architect, senior-backend-engineer]
---

# System Design Patterns Reference

Every distributed pattern solves one problem while introducing operational cost and new failure modes. Reach for the simplest pattern that guarantees correctness under expected failure conditions.

## 1. Reliability & Resilience Patterns

| Pattern | Problem Solved | Implementation Rule | Pitfall |
|---|---|---|---|
| **Transactional Outbox** | DB commits succeed while event bus publish fails (split brain) | Write domain row + `outbox_events` row in **one ACID transaction**; separate relay/CDC publishes to broker with idempotency | Relay lag; consumers must still deduplicate (at-least-once) |
| **Circuit Breaker** | Hanging/hammering a failing downstream service exhausts thread/connection pools | Track rolling error/timeout rate → trip `OPEN` (fail fast) → `HALF-OPEN` probe → `CLOSED` | Setting threshold too low trips on normal jitter; always pair with fallback |
| **Bulkhead** | One slow endpoint/tenant starves pools for the whole service | Separate connection pools, worker queues, and rate quotas per workload/tenant | Over-fragmenting pools reduces idle sharing efficiency |
| **Retry + Exponential Backoff + Jitter** | Transient blips cause failures; synchronized retries cause thundering herd | Only retry **idempotent** operations; sleep `min(cap, base * 2^attempt) * random(0.5..1)` | Retrying non-idempotent POSTs or retrying `400`/`401` errors |
| **Load Shedding & Backpressure** | Queue grows unboundedly until OOM crash | Bound queues tightly; reject early with `503 Retry-After` when latency/depth crosses threshold | Dropping critical work without priority tiers |

## 2. Consistency & Workflow Patterns

- **Saga (Orchestration vs Choreography)**:
  - Use **Orchestration** (central state machine / Temporal) when multi-step flows need visibility, compensating transactions, and clear timeouts.
  - Use **Choreography** (domain events) only for loose, non-critical side effects (e.g., send welcome email after signup) so flows don't turn into invisible spaghetti.
- **CQRS (Command Query Responsibility Segregation)**: Separate write DB (normalized ACID) from read projections (Elasticsearch, denormalized materialized views) ONLY when read/write patterns conflict heavily. Accept and explicitly design UI for eventual consistency lag.
- **Idempotent State Machines**: Enforce explicit allowed transitions (`PENDING → PROCESSING → PAID | FAILED`) using conditional SQL updates (`WHERE status = 'PENDING'`) so duplicate events are harmless no-ops.

## 3. Scaling & Partitioning Patterns

- **Read Replicas**: Scale read-heavy dashboards/feeds; route "read-your-own-writes" sessions back to primary for N seconds after mutation.
- **Caching Tiers**: CDN (edge HTTP cache headers) → In-process L1 (short TTL, immutable config) → Distributed Redis L2 (cache-aside with stampede lock/singleflight).
- **Sharding / Consistent Hashing**: Partition large workloads by `tenant_id` or hashed key only when vertical scaling + read replicas + table partitioning are exhausted. Pick shard keys carefully — cross-shard joins and transactions are painful.
- **Dead Letter Queue (DLQ) + Replay**: Never discard failed async messages silently; park after max retries with full error context and provide an automated/audited replay tool.
