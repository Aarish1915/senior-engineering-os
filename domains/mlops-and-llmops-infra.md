---
name: mlops-and-llmops-infra
description: "Production MLOps & LLMOps infrastructure: model serving, latency/cost routing, token circuit breakers, semantic cache isolation, RAG index freshness pipelines, shadow deployments, and drift monitoring."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-ai-ml-engineer, senior-devops-sre, observability-and-sre-bible]
---

# MLOps & LLMOps Infrastructure

Moving an AI feature from notebook demo to 24/7 production requires strict operational engineering around **latency budgets, token spend caps, RAG index freshness, tenant isolation, evaluation drift, and deterministic fallback**.

## 1. Serving, Routing & Cost Guardrails

- **Token & Spend Circuit Breakers**: Enforce per-tenant daily/monthly rate and token caps at the gateway BEFORE calling paid LLM APIs (`429` + friendly degraded UX when exceeded).
- **Tiered & Multi-Provider Routing**: Wrap vendor SDKs behind a narrow internal interface so you can route simple classification/extraction to fast small models, send complex reasoning to frontier models, and fail over between regions/providers during outages.
- **Prompt Prefix Caching**: Place static system rules and JSON schemas at the very top of the prompt and volatile user context at the bottom to maximize provider KV/prompt-cache hits.
- **Semantic Caching Security Rule**: NEVER share semantic caches across tenants or ACL levels — every cache key MUST include `(tenant_id, acl_scope, model_version, prompt_version)`.

## 2. RAG Index Freshness & ACL Sync

| Operational Hazard | Failure Mode | Production Mitigation |
|---|---|---|
| **Stale Chunks** | Users retrieve deleted docs or outdated pricing | Incremental checksum/timestamp sync (`upsert` modified docs + hard-delete revoked/removed doc chunks) |
| **ACL Leakage** | User loses access to private folder, yet vector DB still leaks chunks | Sync permission metadata immediately on ACL change and enforce tenant/ACL **pre-filtering** before vector scoring |
| **Unversioned Evals** | Output quality drops silently after vendor or embedding update | Pin explicit model snapshots and stamp every trace with `(app_sha, prompt_sha, model_id, embed_model_id, index_version)` |

## 3. Rollout, Telemetry & Graceful Fallback

- **Shadow & Canary Prompt/Model Releases**: Run candidate prompts/models against the automated regression eval suite AND shadow production traffic before shifting user-facing percentages.
- **Live Quality & Cost Telemetry**: Track `P95/P99` TTFT (Time to First Token), schema-validation retry rate, refusal/abstention rate, citation coverage, cost per resolved workflow, and implicit user corrections (immediate re-prompts / thumbs down).
- **Deterministic Fallback**: Critical product paths must degrade cleanly (classic keyword search, cached answers, queued async retry, clear retry UI) when the model gateway times out or returns `503`.

## 4. What To Do / What To Avoid

| ✅ Do | ❌ Avoid |
|---|---|
| Enforce per-tenant token/spend caps at the gateway | Unbounded model calls vulnerable to runaway loops or abuse |
| Sync ACL deletions into vector/search stores immediately | Serving revoked private documents from stale embeddings |
| Partition semantic caches by `(tenant, acl, prompt_sha)` | Sharing cached LLM answers across organizations |
| Run shadow evals before promoting prompt/model versions | Swapping frontier/fast models in production blindly |

## Pairing
Combine with: `senior-ai-ml-engineer`, `ai-application-patterns`, `observability-and-sre-bible`, `senior-devops-sre`.
