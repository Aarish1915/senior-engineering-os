---
name: browser-verification
description: "Runtime UI & browser verification workflow using Playwright or Chrome DevTools: console errors === 0, HTTP 4xx/5xx network checks, loading/error/offline states, responsive 375px/1440px layout, keyboard a11y, and auth cookie checks."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [senior-frontend-engineer, ui-ux-laws, verify-before-done]
---

# Runtime Browser Verification Workflow

Static JSX/CSS review never guarantees a working web UI. Before marking any frontend, dashboard, checkout, or interactive page change as verified, validate it in a real headless or DevTools-connected browser whenever browser tooling is available (otherwise report `NOT VERIFIED` explicitly).

## 1. Zero-Error Console & Network Gate
1. Navigate through every modified route and interactive flow (happy path + validation error + auth redirect).
2. Assert **zero uncaught `pageerror` exceptions** and **zero unexpected `console.error` warnings**.
3. Inspect network requests: flag any unexpected `4xx`/`5xx`, CORS errors, failed assets, or sequential **waterfall** fetches that belong in parallel (`Promise.all`).

## 2. State Completeness Check
Verify visually and programmatically that UI surfaces handle all five real-world states without layout shifts or blank screens:
- **Loading** (skeleton/spinner without disabling page navigation unnecessarily)
- **Empty** (clear guidance / CTA, never broken blank table)
- **Validation / Server Error** (actionable inline message, preserved user input)
- **Slow 3G / Offline** (graceful retry or timeout notice)
- **Expired Auth / Session** (clean redirect or silent refresh, never uncaught 500)

## 3. Responsive & Keyboard Accessibility Check
1. Test at mobile (`375x812`) and desktop (`1440x900`) viewports — zero horizontal overflow, overlapping sticky headers, or clipped modals.
2. Navigate primary forms/menus via `Tab` / `Shift+Tab` / `Enter` / `Escape`: confirm visible focus rings, `<button>` (never clickable `<div>` without keyboard/ARIA semantics), and explicit `<label>` controls.

## 4. Browser Security Spot-Check
- Session auth cookies use `HttpOnly`, `SameSite`, and `Secure` (never raw JWTs in `localStorage` when avoidable).
- User-generated / rich-text output renders safely without executing `<script>` or `onerror=` payloads.

## 5. Evidence Output & Pairing
- Capture Playwright pass/fail summary or DevTools console/network snapshot before claiming UI verification.
- Combine with `senior-frontend-engineer`, `ui-ux-laws`, and `verify-before-done`.
