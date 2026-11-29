---
name: prompt-engineering-mastery
description: "Senior prompt engineering reference: prompt anatomy, explaining why vs shouting, XML tag separation, few-shot example discipline, reasoning/CoT vs native thinking models, tool description design, prompt caching, and eval-driven iteration."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [prompt-self-improvement, ai-application-patterns, anti-hallucination]
---

# Prompt Engineering Mastery

A prompt is a **technical specification written for a literal, stateless reader**. Every flaw in model output usually traces back to missing context, ambiguous done-criteria, buried instructions, or weak examples.

## 1. First Principles

1. **Supply Missing Context**: The model doesn't know your codebase, users, quality bar, or failure costs unless provided.
2. **Explain the *Why*, Not Just Bare Prohibitions**: `"Keep replies under 80 words because they render in a narrow SMS banner"` generalizes far better than `"NEVER write >80 words"`.
3. **Positive Framing > Negative Priming**: `"Write plain concise prose"` beats `"Do NOT use buzzwords or filler"`. Pair unavoidable prohibitions with the desired alternative.
4. **Stop Shouting**: Overusing `ALWAYS / NEVER / CRITICAL` causes brittle over-application on modern reasoning models. Reserve strong emphasis for the 1–2 genuine hard invariants.
5. **Order Matters (Long-Context Hygiene)**: Put **stable system instructions first** (maximizes provider prompt caching!), **long reference documents/data next** in clean XML tags (`<context>`, `<document>`), and the **specific task query at the very end** (improves attention & accuracy).

## 2. Anatomy of a High-Performing Prompt

1. **Role & Audience** (1–2 crisp lines — avoid cheesy fictional backstories)
2. **Goal & Done Criteria** (what success achieves and how it's judged)
3. **Context & Grounding Rules** (tagged inputs + `"If missing, say UNKNOWN"` abstention rule)
4. **Ordered Steps / Constraints** (only where order matters; keep short & prioritized)
5. **Diverse Few-Shot Examples** (`2–5` realistic `<example>` blocks covering normal, hard edge case, and `"unknown"` abstention — mark clearly as examples so model doesn't copy dummy values literally)
6. **Output Schema / Contract** (exact JSON schema or markdown template)

## 3. Writing Sharp Tool Descriptions (For Agents)

A tool description IS a prompt. Every tool schema must state:
- **What** it does & **when to use** it vs overlapping tools
- **When NOT to use** it (common traps)
- **Parameter units, formats & examples** (`"limit": integer 1-100, default 20`; `"path": absolute path`)
- **Side effects & failure behavior** (`"Read-only"` vs `"Deletes permanently; requires confirmation"`)

## 4. Reasoning & Model-Specific Nuance

- **Native Thinking Models** (Gemini Thinking, Claude Thinking, o-series): Give high-level analytical goals and clear verification criteria rather than micromanaging rigid step-by-step `"Think Step 1... Step 2..."` recipes that can interfere with native reasoning.
- **Non-Thinking / Fast Models** (Flash/Haiku): Use explicit `<analysis>` scratchpads, prompt chaining (Extract → Verify → Format), and strict few-shot examples.
- **Evaluate on Distributions**: One good run is an anecdote; measure across 20+ diverse cases + held-out checks before declaring a prompt ready.
