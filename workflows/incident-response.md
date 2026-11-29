---
name: incident-response
description: "Production incident triage, mitigation-first rollback, evidence preservation, timeline reconstruction, blameless 5-whys postmortem, and preventive regression gates."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [observability-and-sre-bible, debugging-protocol, error-discipline]
---

# Production Incident Response Protocol

During a live outage, P0 regression, 5xx spike, or data-corruption incident, **stop refactoring and stabilize service first**. Every extra speculative change during an active outage widens the blast radius and destroys forensic evidence.

## Phase 1: Triage & Stabilize (First 5 Minutes)
1. **Declare severity (`P0`–`P2`)** and impact scope (which endpoints, tenants, regions, or background jobs are affected).
2. **Preserve volatile evidence BEFORE restarting or rolling back**: capture recent error logs, stack traces, active DB lock queries, deployment SHA, and failing request IDs (`x-correlation-id`).
3. **Mitigate immediately — do NOT debug by refactoring prod**:
   - Bad deploy → rollback to last green commit/image (`git revert` or artifact redeploy).
   - Feature regression → disable feature flag or shed load cleanly.
   - Traffic/retry storm → tighten rate limit, enable circuit breaker, stop runaway queue consumers.
   - Database lock/saturation → identify blocking PID / missing index before running blind restarts.

## Phase 2: Verify Recovery
1. Check health endpoints, error rate, P95/P99 latency, and queue depth until stable.
2. Confirm no silent partial failures (e.g., webhook events dropped or duplicate charges queued).
3. Only move to root-cause debugging after user impact is mitigated (or documented as blocked).

## Phase 3: Root Cause & Blameless Postmortem
1. Reconstruct timeline: first deploy/config change → first error → detection → mitigation → recovery.
2. Run **5-Whys** across technical, process, and detection gaps (*why did tests/CI/monitoring miss this?*).
3. Write a failing reproduction test that captures the exact incident condition, fix the root cause with a minimal diff, verify it passes, and record durable action items in `MISTAKES.md` and `LESSONS_LEARNED.md`.

## Anti-Patterns Rejected
- Rewriting unrelated modules mid-outage instead of rolling back.
- Restarting containers repeatedly while erasing unpersisted logs.
- Closing an incident once traffic recovers without a regression test or monitoring alert fix.
