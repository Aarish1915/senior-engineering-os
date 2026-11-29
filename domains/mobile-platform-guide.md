---
name: mobile-platform-guide
description: "Production mobile engineering reference covering iOS (Swift/SwiftUI), Android (Kotlin/Compose), React Native, Flutter, offline-first sync, battery/memory discipline, mobile security, push/deep links, and store release gates."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-mobile-engineer, senior-security-engineer]
---

# Mobile Platform Guide

Mobile runs on battery-constrained, thermally throttled devices across flaky cellular networks — and once a bad binary ships to App Store / Play Store, you cannot instantly roll back every user's device. Build **offline-resilient, backward-compatible, low-overhead clients**.

## 1. Offline-First & Flaky Network Rules

- **Local Source of Truth**: Read UI state from local persistence (SQLite / Room / CoreData / WatermelonDB) and sync server deltas asynchronously so slow 3G or offline startups remain instantaneous.
- **Idempotent Mutation Queue**: Enqueue offline writes with client-generated UUIDv7 + `Idempotency-Key` headers; retry with exponential backoff respecting OS background execution limits (WorkManager / BGTaskScheduler).
- **Timeouts & Cancellation**: Cancel in-flight requests when screens unmount; handle `401` token refresh with a **single-flight mutex** so 5 concurrent expired calls don't trigger 5 conflicting refresh-token rotations.

## 2. Mobile Security Non-Negotiables

| Surface | Never Do | Required Standard |
|---|---|---|
| **Token Storage** | `UserDefaults`, `SharedPreferences`, `AsyncStorage` | iOS **Keychain** / Android **EncryptedSharedPreferences** / Keystore |
| **API Keys** | Bundle private third-party secret keys in APK/IPA (trivial to decompile) | Proxy privileged third-party calls through your own backend |
| **Sensitive Screens** | Leave banking/PII screens visible in OS app-switcher snapshots | Blur/mask sensitive views on background transition (`FLAG_SECURE` / `applicationWillResignActive`) |
| **Deep Links / Universal Links** | Blindly navigate or execute actions from unvalidated URL parameters | Validate route allowlists, authenticate state-changing links, verify domain `assetlinks.json` / `apple-app-site-association` |

## 3. Performance, Releases & Compatibility

- **Main Thread Discipline**: Zero synchronous disk I/O, JSON parsing (>100KB), or image decoding on UI thread; stay under 16ms/frame (8ms on 120Hz ProMotion).
- **Pagination & Image Decoding**: Decode bitmaps at exact target display size; enforce memory cache limits; always paginate feeds.
- **API & Schema Compatibility**: Mobile users stay on old versions for months. Never break older API payloads silently; ship an explicit minimum-supported-version config endpoint (`/app-config`) for graceful **soft upgrade** vs **forced security upgrade** prompts.
- **Pre-Submit Store Checklist**: Test cold start on low-end hardware, verify privacy manifest/data safety declarations match actual SDKs, test permission denial & permanent denial flows gracefully.
