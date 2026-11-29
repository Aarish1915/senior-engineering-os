---
name: prompt-self-improvement
description: "Systematic eval-driven workflow for improving prompts, system instructions, and skill files: baseline eval set → error clustering → targeted single-cause edits → regression check → versioned changelog. Never tweak prompts on intuition alone."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: meta
dependencies: [prompt-engineering-mastery, evidence-based-reasoning]
---

# Prompt & Skill Self-Improvement Protocol

Prompt changes without evaluations are superstitious edits: fixing one example often silently breaks three others. Treat prompts and skills exactly like production code.

## The Improvement Loop

```
Baseline Eval Set → Run & Collect Real Outputs → Cluster Failure Modes →
Edit ONE Root Cause (Explain WHY + Add Edge Example) → Re-Run Full + Held-Out Set →
Keep Only Measurable Wins → Log Change in DECISIONS.md
```

## Step-by-Step Discipline

1. **Build a Grounded Eval Set First (10–30 realistic cases)**:
   - Include typical tasks, ugly edge cases, ambiguous inputs, and adversarial/hallucination traps.
   - Split a **held-out set** you don't tune directly against so you detect overfitting.
2. **Diagnose Real Failures From Transcripts**:
   - Classify each failure: *Missing context? Ambiguous schema? Hallucinated API? Ignored constraint due to conflicting rules? Context buried in the middle?*
3. **Fix the Cause, Not Symptoms**:
   - Prefer explaining **why** a constraint exists over shouting `ALWAYS / NEVER` in all caps (excessive caps cause brittle over-application).
   - Prefer positive instructions ("Write concise bullet points") over negative priming ("Don't write long paragraphs").
   - Place critical instructions at the **beginning** AND concise reinforcement near the **end** (mitigates lost-in-the-middle).
   - Remove redundant or contradictory rules (ablation: delete a rule and check if eval score changes).
4. **Verify Across Multiple Runs & Models**:
   - Because LLMs are probabilistic, run `k >= 3` trials on flaky cases and test across target models (e.g., Gemini Hydrogen + Claude) before finalizing.

## Anti-Patterns

- Adding 20 new `CRITICAL MUST` lines every time one prompt fails (bloats prompt and degrades compliance on all rules).
- Judging a prompt change on a single cherry-picked example.
- Overfitting wording to 2 dev cases while breaking generalization.

## Pairing

Combine with: `prompt-engineering-mastery`, `senior-ai-ml-engineer`, `evidence-based-reasoning`.
