---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Shared database models

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The Sequelize package defines tables and their relationships in TypeScript. Consumers initialize the model registry before database work. Connection settings use the PG_ prefix and include configurable pooling, schema and SSL.

1. Start with the registry under src/models/_index.ts.
2. Check the model file for fields and _associations.ts for the foreign keys.
3. Follow the consuming service’s startup code for schema readiness.

Sources: `db-models/src/models/_connection.ts`, `db-models/src/models/_index.ts`, `db-models/src/models/_associations.ts`, `db-manager/src/index.ts`.
