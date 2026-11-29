---
name: ui-ux-laws
description: "Practical UI/UX engineering reference covering human psychology laws (Fitts, Hick, Jakob, Miller, Doherty, Gestalt), WCAG 2.2 AA accessibility checklists, responsive layout grids, state matrices, and design token discipline."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-ui-ux-designer, senior-frontend-engineer]
---

# UI/UX Laws & Accessibility Standards

Good interfaces respect human attention, motor control, and assistive technology. Never ship a "happy-path-only" screen: design every state and enforce accessibility at the component level.

## 1. Applied UX Laws

| Law | Design Rule | Concrete Implementation |
|---|---|---|
| **Fitts's Law** | Target acquisition time scales with distance and inversely with size | Touch targets `>= 44×44px` (min `24×24px` WCAG 2.2); primary action close to context; destructive actions separated |
| **Hick's Law** | Choice latency grows logarithmically with options | Limit nav items (`<= 7`); collapse advanced settings behind progressive disclosure; pick smart defaults |
| **Jakob's Law** | Users spend most time on OTHER sites and expect standard conventions | Keep logo top-left, search/auth top-right, standard form labels above inputs, recognizable icons + text |
| **Miller's Law** | Working memory holds `7 ± 2` chunks | Group long forms into clear steps; break dense dashboards into scannable 3–4 card rows |
| **Doherty Threshold** | `< 400ms` feels instant; `> 1s` breaks flow | Optimistic UI for safe toggles, skeleton loaders matching exact layout geometry (avoid CLS), cancelable progress for slow jobs |
| **Postel's / Forgiving UI** | Accept flexible human formats; guide recovery gently | Parse phone/card spaces automatically; never wipe an entire form on validation error; focus the first invalid field |

## 2. The 6 Mandatory UI Component States

Every data-driven component or screen MUST explicitly handle all 6 states before review:
1. **Default / Populated** (short text, average text, and extreme 100-char edge wrapping!)
2. **Loading** (skeleton/spinner with `aria-busy="true"` — avoid full-screen flashes on quick updates)
3. **Empty** (clear explanation + primary action CTA to create first item, not a blank box)
4. **Error** (actionable plain-English reason + Retry button — handle offline/slow 3G gracefully!)
5. **Disabled / Pending Mutation** (prevent double-submit on checkout/delete buttons!)
6. **Focus / Keyboard / Reduced Motion** (`:focus-visible` ring >= 2px contrast, `prefers-reduced-motion: reduce`)

## 3. WCAG 2.2 AA Quick Audit

- **Contrast**: `>= 4.5:1` body text, `>= 3:1` large text (`>= 18pt` / `14pt bold`) and UI borders/icons.
- **Semantics First**: `<button>` triggers actions, `<a href>` navigates URLs, `<label for>` binds inputs. Never put `onClick` on `<div>` or `<span>`.
- **Modals & Drawers**: Trap keyboard focus inside while open, close on `Escape`, restore focus to triggering button on close, set `role="dialog" aria-modal="true"`.
- **Live Announcements**: Screen-reader toast/status alerts use `aria-live="polite"` (or `assertive` only for urgent errors).
- **Never color-only**: Pair red/green error/success badges with icons and clear text labels.
