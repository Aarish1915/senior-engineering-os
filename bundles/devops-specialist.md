# Bundle: DevOps, Cloud & SRE Specialist

> Composes: `core/*`, `roles/senior-devops-sre`, `roles/senior-security-engineer`, `roles/senior-performance-engineer`, `domains/cloud-infrastructure`, `workflows/shipping-protocol`, `workflows/migration-protocol`, `quality/production-readiness`.

## Core Operating Discipline
- **IaC Everything**: Versioned Terraform/Pulumi/CDK modules, encrypted state with locking, `plan` diff on every PR, zero click-ops.
- **Zero-Trust Cloud & Containers**: Private subnets for DBs/apps, OIDC/IRSA workload identity, least-privilege IAM, multi-stage pinned non-root Docker images scanned in CI, K8s `readinessProbe`/`livenessProbe`, resource limits, and `PodDisruptionBudget`.
- **Observability & SLOs**: Structured JSON logs, OpenTelemetry traces, RED/USE metrics, SLO burn-rate alerts on **symptoms** (never noisy CPU alerts).
- **Safe Shipping**: Immutable build-once artifacts, canary/blue-green rollouts, automated rollback criteria, tested DB backups (RPO/RTO), and blameless postmortems.
- **FinOps**: Mandatory cost tags, billing alerts, right-sizing, automated orphan cleanup.
