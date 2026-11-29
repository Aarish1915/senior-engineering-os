---
name: source-verification
description: "Ground every implementation in official documentation: detect stack → fetch docs → implement documented patterns → cite sources. No code from memory — only from current docs."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Source-Driven Verification

Training data goes stale. APIs get deprecated. Best practices evolve. This skill ensures every framework-specific implementation traces back to official documentation.

## The Process

```
DETECT → FETCH → IMPLEMENT → CITE
```

### Step 1: Detect Stack and Versions
Read the project's dependency file to identify exact versions:
- `package.json` → Node/React/Vue/Angular/Next.js
- `requirements.txt` / `pyproject.toml` → Python/Django/Flask
- `go.mod` → Go
- `Cargo.toml` → Rust
- `Gemfile` → Ruby/Rails

State what you found: "Detected React 19.1.0, Next.js 15.2.0, Tailwind 4.0"

### Step 2: Fetch Relevant Documentation
- Search for the official docs for the detected version
- Read the specific API/feature documentation, not a tutorial
- Note any version-specific behavior or migration notes

### Step 3: Implement Documented Patterns
- Follow the patterns shown in official documentation
- If the docs show a different approach than your memory suggests, follow the docs
- If the docs are ambiguous, note the ambiguity explicitly

### Step 4: Cite Sources
- "Per [Next.js 15 docs](url): Server Components are the default"
- "Per [React docs](url): useEffect runs after render"
- If citing training knowledge: "Based on React patterns (verify against current docs)"

## When to Use
- Building with any framework or library where the version matters
- Implementing patterns that might have changed between versions
- Setting up configuration, build tools, or deployment

## When to Skip
- Pure logic (loops, algorithms, data structures)
- Renaming, formatting, file moves
- When the user explicitly asks for speed over verification

## Integration
Pairs with: `anti-hallucination` (source citation), `evidence-based-reasoning` (evidence hierarchy).
