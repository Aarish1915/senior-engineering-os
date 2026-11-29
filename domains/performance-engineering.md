---
name: performance-engineering
description: "Senior performance engineering guide: latency budgets, profiling (CPU/heap/IO/DB), tail latency (P95/P99), caching math, connection pooling, frontend Core Web Vitals, load/soak testing, and capacity modeling."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-performance-engineer, senior-database-engineer, senior-frontend-engineer]
---

# Performance Engineering Reference

Premature optimization creates complex garbage; unmeasured code creates outages under load. **Profile first, target the largest bottleneck on the critical path, and verify before/after percentiles on production-scale data.**

## 1. Fundamental Performance Laws

- **Amdahl's Law**: Maximum speedup from parallelizing fraction $p$ is $\frac{1}{(1-p) + p/N}$. Optimize the serial bottleneck (locks, single DB writer, sequential awaits) first.
- **Little's Law**: $L = \lambda \times W$ (Concurrency = Throughput $\times$ Average Latency). If a slow DB query raises latency 5x, required DB connections/workers jump 5x — exhausting pools and causing cascading timeouts.
- **Tail Latency at Scale**: If a page fans out to 20 independent backend calls and each has a 1% slow tail (`P99`), `1 - 0.99^20 ≈ 18%` of user requests hit the slow tail. Design fan-outs with parallel calls, hedged requests/timeouts, and budgets.

## 2. Backend & Database Optimization Checklist

| Bottleneck | How to Confirm | Proven Fix |
|---|---|---|
| **N+1 Queries** | Count SQL queries per HTTP request in dev logs | `JOIN`, `WHERE id = ANY($1)`, DataLoader batching |
| **API Waterfall** | Sequential `await a(); await b();` for independent calls | `Promise.all([a(), b()])` or BFF aggregation |
| **High TTFB** | Measure server processing breakdown (`Server-Timing` header) | Missing composite/partial index, uncached cold aggregations, synchronous I/O |
| **Pool Exhaustion** | High wait time acquiring DB connection | Size pool via `connections ≈ (cores * 2) + effective_spindle`, deploy PgBouncer, kill idle-in-tx |
| **Memory Leak / GC Pause** | Soak test showing monotonic heap RSS growth | Unbounded in-memory caches/arrays, unclosed streams/listeners, huge JSON buffering |
| **Cache Stampede** | DB CPU spikes every time popular cache key expires | Singleflight/mutex coalescing, probabilistic early expiration, stale-while-revalidate |

## 3. Frontend & Network Performance

- **Avoid Waterfall Chains**: Preload critical fonts/CSS/API calls; parallelize independent data fetches at route entry rather than inside nested child components.
- **Core Web Vitals**:
  - **LCP (<2.5s)**: SSR/SSG HTML, `fetchpriority="high"` on hero image, AVIF/WebP sizing, zero render-blocking scripts.
  - **INP (<200ms)**: Keep event handlers short, yield to main thread (`scheduler.yield()` / `setTimeout(0)`), virtualize long lists (>100 rows), debounce heavy filters, move crunching to Web Workers.
  - **CLS (<0.1)**: Explicit `width`/`height` or `aspect-ratio` on images/ads/embeds, `font-display: swap` with matched fallback metrics.
- **Payload Discipline**: Paginate endpoints, enable Brotli/Gzip, split routes dynamically (`import()`), enforce bundle size budgets in CI.

## 4. Load, Stress & Soak Testing Rules

1. **Realistic Data**: Never benchmark on a 50-row local DB; seed realistic cardinality (e.g., 1M rows) so the query planner chooses real production plans.
2. **Test Three Shapes**:
   - **Load**: Expected peak RPS + 50% headroom for 15–30 min.
   - **Spike**: Sudden 5x burst (flash sale / webhook storm) — verify autoscaling/rate-limiting protects DB.
   - **Soak**: Moderate steady load for 2–6 hours — exposes memory leaks, FD leaks, connection leaks, and disk log bloat.
3. **Never Trust Averages**: Gate SLOs on **P95 and P99** latency alongside error rate (`<0.1%`).
