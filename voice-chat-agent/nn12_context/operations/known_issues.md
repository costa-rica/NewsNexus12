---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Known gaps

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The canon’s Flask description has drifted from the FastAPI entry point. The API port also differs between the canon’s development note and the current source fallback. Production runtime values need a dated snapshot.

- For Python routing, use worker-python/src/main.py.
- For API port fallback, use api/src/config/env.ts. For live ports, ask the host agent.
- Backup memory pressure remains worth investigating: the current exporter still calls findAll per table. The Mac cannot establish current production memory usage or backup success.

Sources: `docs/_CANONICAL_RULES.md`, `worker-python/src/main.py`, `api/src/config/env.ts`, `db-manager/src/modules/backup.ts`.
