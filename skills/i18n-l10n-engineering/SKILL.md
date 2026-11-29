---
name: i18n-l10n-engineering
description: "Production internationalization and localization engineering: ICU message formats, pluralization rules, RTL CSS logical properties, Intl currency/date formatting, timezone storage, pseudo-localization, and Unicode DB collation."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-frontend-engineer, senior-ui-ux-designer, database-mastery]
---

# Internationalization (i18n) & Localization (l10n)

Retrofitting i18n into a hardcoded English/USD/LTR codebase costs 5x more than adopting a handful of non-invasive habits upfront. Build locale, currency, RTL directionality, and timezone handling cleanly from day one.

## 1. String & Grammar Discipline

- **Never Concatenate Translated Strings**: Word order changes dramatically across languages (`"You have " + count + " new items"` breaks Japanese, Arabic, Turkish, and German grammar).
- **Use ICU MessageFormat Always**: Support named parameters, genders/selects, and language-specific plural rules (`zero`, `one`, `two`, `few`, `many`, `other` — Russian and Arabic require `few`/`many` beyond English's simple singular/plural).
- **Keep Keys Semantic & Co-Located**: Use structured namespace keys (`checkout.submit.label`) rather than raw English strings that break translations on minor copy tweaks.
- **Avoid Text Inside Images/SVGs**: Render copy as DOM text so translators and screen readers can localize it cleanly.

## 2. Dates, Numbers, Timezones & Multi-Currency

| Domain | Wrong Habit | Production Standard |
|---|---|---|
| **Currency** | Hardcode `$` or divide blindly by `100` | Store ISO-4127 `currency` code (`USD`, `INR`, `JPY` = 0 decimals, `BHD` = 3 decimals); render via `Intl.NumberFormat(locale, { style: 'currency', currency })` |
| **Dates & Time** | Server-local timestamps or hardcoded `MM/DD/YYYY` | Store UTC (`TIMESTAMPTZ`); format at edge via `Intl.DateTimeFormat(locale, { timeZone: userTz })` |
| **Sorting & Search** | Naive JS ASCII `.sort()` | Use `Intl.Collator(locale)` or locale-aware DB collations |

## 3. RTL Layout & Visual Testing

- **CSS Logical Properties**: Use `margin-inline-start`, `padding-inline-end`, `inset-inline-start` (Tailwind `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) instead of `left`/`right`.
- **Dynamic Document Direction**: Set `<html dir="rtl" lang="ar">` for Arabic/Hebrew/Urdu; mirror directional icons (back/forward arrows) while keeping media playback & clock icons unmirrored.
- **Layout Expansion Buffer**: German, Russian, and French copy runs 30–50% longer than English. Avoid fixed-height/fixed-width buttons; test with **pseudo-localization** (`[!! Ẑḗḗřǿ !!]`) and long strings before translating.

## 4. Database Unicode Hygiene

- Enforce true UTF-8 (`UTF8` in Postgres; **`utf8mb4`** in MySQL — MySQL's legacy `utf8` silently corrupts 4-byte emojis and CJK supplementary characters!).
- Normalize Unicode (`NFC`) at ingestion before uniqueness comparisons on emails/handles.
