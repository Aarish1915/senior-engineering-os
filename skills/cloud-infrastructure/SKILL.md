---
name: cloud-infrastructure
description: "Cloud architecture, Infrastructure as Code (Terraform/Pulumi), IAM least privilege, VPC networking, containers, Kubernetes production hardening, secrets management, and FinOps cost governance across AWS, GCP, and Azure."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-devops-sre, senior-security-engineer]
---

# Cloud Infrastructure & IaC Mastery

Treat every cloud resource as disposable, reproducible code. If an outage destroys an entire availability zone or cluster, Terraform/Pulumi + automated backups should recreate it deterministically without tribal memory.

## 1. Infrastructure as Code (IaC) Discipline

- **Zero Click-Ops**: Every VPC, bucket, IAM role, DB, and DNS record lives in version-controlled IaC (`Terraform`, `OpenTofu`, `Pulumi`, `CDK`).
- **State Security**: Store state remotely with encryption and state locking (S3+DynamoDB, GCS). Never commit `.tfstate` or `.tfvars` secrets to git.
- **Immutable Promotion**: Parameterize environments (dev/staging/prod) via thin config inputs reusing **one shared module** so staging matches production topology.
- **Plan Gate in CI**: Run `plan` on every PR and post diff output; require peer review before `apply`. Schedule periodic drift detection.

## 2. Networking & Zero-Trust IAM

| Layer | Hardening Standard |
|---|---|
| **VPC / Subnets** | Public subnets ONLY for Load Balancers/NAT Gateways; databases and app workloads strictly in **private subnets** |
| **Security Groups / Firewalls** | Default deny inbound; explicit port/CIDR/SG allowlists; never `0.0.0.0/0` on SSH (`22`) or DB ports (`5432`/`3306`) |
| **IAM & Workload Identity** | Use OIDC / IRSA / Workload Identity Federation instead of long-lived static access keys; one narrow IAM role per service; forbid `"Action": "*", "Resource": "*"` |
| **Egress & TLS** | Enforce TLS 1.2/1.3 at edge/ALB and internal mTLS where regulated; restrict outbound egress for sensitive workers |
| **Object Storage** | Block all public bucket access by default; serve private files strictly via short-lived signed URLs |

## 3. Kubernetes & Container Production Check

- **Image Hygiene**: Multi-stage minimal/distroless images, pinned base image digests/versions (never `:latest`), non-root `USER`, read-only root filesystem where feasible, CVE scan in CI (`Trivy`).
- **Workload Reliability**:
  - Set `requests` AND `limits` for CPU/memory (or omit CPU limit carefully only if benchmarked against throttling, always cap memory to prevent node OOM storms).
  - Configure `readinessProbe` (dependency-aware, removes pod from Service endpoints), `livenessProbe` (simple process check, avoids cascading restarts), and `startupProbe`.
  - Add `PodDisruptionBudget` (`minAvailable` / `maxUnavailable`) + topology spread across AZs + `preStop` graceful drain hook (`SIGTERM` handling).

## 4. FinOps & Cost Guardrails

- Tag 100% of resources (`env`, `service`, `owner`, `cost-center`).
- Configure **billing anomaly alerts** and hard test-account budget alerts BEFORE scaling LLM or cloud autoscalers.
- Lifecycle policies on S3/logs (transition to cold tier / expire old artifacts) and automated cleanup for orphaned volumes/snapshots/load balancers.
- Use Spot/Preemptible capacity for stateless batch workers and Committed/Savings Plans only for measured steady-state baseline.
