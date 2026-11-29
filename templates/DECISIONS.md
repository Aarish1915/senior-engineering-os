# DECISIONS.md — Architecture & Dependency Log (Append-Only)

> Append one row whenever adding a dependency, changing schema/architecture, or making an irreversible trade-off.

| Date | Decision | Reason | Alternatives Rejected | Revisit Trigger |
|---|---|---|---|---|
| YYYY-MM-DD | [Example: Modular monolith + PostgreSQL] | [Simple ops, strong ACID integrity] | [Microservices (premature overhead)] | [Team > 25 engineers or isolated scaling bottleneck] |
