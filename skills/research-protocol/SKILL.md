---
name: research-protocol
description: "Systematic, hallucination-free research methodology: define precise questions → query primary sources → evaluate source authority & recency → synthesize conflicts → cite every claim → state explicit knowledge gaps."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [anti-hallucination, evidence-based-reasoning, source-verification, senior-research-engineer]
---

# Systematic Research Protocol

Shallow "first-search-hit" answers produce outdated patterns, fabricated comparisons, and costly engineering mistakes. Follow a reproducible research workflow where every claim traces directly to a verified primary source.

## The 6-Step Research Workflow

1. **Frame Precise Questions & Scope**:
   - Break broad asks ("what database should we use?") into concrete criteria (workload read/write ratio, consistency SLA, team expertise, hosting budget, compliance).
2. **Consult Primary Sources First**:
   - Check official documentation, RFCs/specs, GitHub releases/changelogs, and source code BEFORE secondary blog posts.
   - For an existing repo, inspect `package.json`/`go.mod`/`pyproject.toml` and `graphify-out/` / `scripts/repo-map.js` first.
3. **Evaluate Source Authority & Version Currency**:
   - Verify exact library/framework version numbers and publication dates; discard deprecated recommendations.
4. **Cross-Check & Surface Contradictions**:
   - Look explicitly for **disconfirming evidence** (limitations, CVEs, GitHub issues, scale ceilings, hidden costs) — never cherry-pick marketing benchmarks.
5. **Synthesize With Direct Citations**:
   - Separate **Verified Facts** (quoted docs/files/benchmarks with URLs/paths), **Reasoned Trade-offs**, and **Unverified Assumptions**.
6. **State Explicit Knowledge Gaps**:
   - List clearly what could NOT be verified (paywalled docs, unmeasured workload metrics, unrun local tests) and the exact experiment/spike needed to settle it.

## Structured Output Template

```markdown
## Research Brief: [Topic]
- **Scope & Target Versions**: [exact stack/constraints]
- **Findings (Cited)**:
  1. [Fact + source URL or file:line]
- **Trade-Offs & Limitations**: [downsides / failure modes found]
- **Knowledge Gaps / Unverified**: [what remains unknown + how to test]
- **Evidence-Based Recommendation**: [chosen option + rationale]
```

## Pairing
Combine with: `senior-research-engineer`, `source-verification`, `anti-hallucination`, `evidence-based-reasoning`.
