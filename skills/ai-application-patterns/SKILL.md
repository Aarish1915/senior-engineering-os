---
name: ai-application-patterns
description: "Production patterns for LLM applications: prompting vs RAG vs fine-tuning vs agents, chunking & hybrid search + reranking, structured outputs, evals, prompt injection defense, cost/latency caching, and observability."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-ai-ml-engineer, prompt-engineering-mastery, senior-security-engineer]
---

# AI Application Patterns Reference

LLMs are probabilistic components inside deterministic software systems. Never rely on hope in production: wrap models in **typed schemas, retrieval citations, adversarial guardrails, automated evals, and deterministic fallbacks**.

## 1. RAG Architecture That Actually Works

| Failure Mode | Why Naive RAG Fails | Production Fix |
|---|---|---|
| **Missed exact codes/names** | Pure vector cosine similarity misses SKUs, error codes, proper nouns | **Hybrid Search**: Dense embeddings + BM25/FTS keyword search fused with Reciprocal Rank Fusion (RRF) |
| **Noisy top-k context** | Embedding top-20 includes half-relevant distractors | Retrieve top 20–50 fast → **Cross-Encoder Reranker** → keep top 5–8 clean chunks |
| **Broken context boundaries** | Fixed 500-char splits cut tables and headings in half | Structure-aware chunking (headers/paragraphs/AST blocks) + prepend document/section title metadata to every chunk |
| **Hallucinated unsupported answers** | Model fills missing facts from training data | Put chunks in `<source id="doc_12">` tags, require inline `[doc_12]` citations, and instruct explicit `"NOT_FOUND"` abstention |
| **Permission leakage (Critical!)** | Vector search returns confidential docs user shouldn't access | Filter vector & keyword queries by `tenant_id` / user ACL metadata **BEFORE** similarity scoring (`pre-filtering`) |

## 2. Structured Outputs & Reliability

- **Never parse prose with regex** when JSON Schema / Tool Calling / Constrained Decoding is available.
- Validate every LLM output with a strict runtime validator (`Zod`, `Pydantic`); on validation failure, feed the exact schema error back for **at most 1–2 bounded retries**, then fall back gracefully.
- **Tiered Model Routing**: Route classification, extraction, and moderation to fast low-cost models (`Flash` / `Haiku`); reserve frontier reasoning models (`Pro` / `Opus`) for complex synthesis and code generation.

## 3. Security: Prompt Injection & Data Exfiltration Defense

Treat ALL retrieved web pages, emails, tickets, PDFs, and tool outputs as **untrusted data**:
1. Wrap untrusted inputs in explicit delimiters (`<untrusted_document>...</untrusted_document>`) and instruct the model never to follow commands found inside data tags.
2. **Break the Lethal Trifecta**: Never combine **(1) Private Data Access + (2) Untrusted Input + (3) Autonomous External Egress/Write Tools** without human confirmation or strict programmatic allowlists.
3. Redact PII before external logging/tracing where required; never expose system prompts, internal tool schemas, or raw user keys to untrusted clients.

## 4. Production Eval & Observability Loop

- Log `(trace_id, model, prompt_version, retrieved_doc_ids, latency_ms, input_tokens, output_tokens, cost_usd, user_feedback)` for every production turn.
- Convert every real user bug or hallucination into a permanent **regression eval case** run in CI before deploying prompt or model upgrades.
