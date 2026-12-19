---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:18:17Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Known gaps

Inspected commit `7158c0355066` · Built 2026-12-19 UTC

The canon’s Flask description has drifted from the FastAPI entry point. The API port also differs between the canon’s development note and the current source fallback. Production runtime values need a dated snapshot.

- For Python routing, use worker-python/src/main.py.
- For API port fallback, use api/src/config/env.ts. For live ports, ask the host agent.
- Backup memory pressure: both exporters, the API's (portal-triggered) and db-manager's, load each whole table and build one CSV string per table. A batched export fix is planned but not implemented. The Mac cannot establish current production memory usage, heap limit or backup success.

## From the nn12dev snapshot, 2026-12-18 UTC

- All NewsNexus12 services are stopped and disabled at boot. On December 14 the four runtime services were running. This blocks portal backup tests and live API heap measurement on dev.
- The newest nn12dev backup is about 39 days old, and the db-manager timer has no next trigger.
- The weekly-flow-02 timer is not installed on nn12dev.
- The code running in each process is not proven to match the checkout commit.
- Whether these are intentional for a dev host is an open question for Nick.

Sources: `api/src/modules/adminDb.ts`, `docs/_CANONICAL_RULES.md`, `worker-python/src/main.py`, `api/src/config/env.ts`, `db-manager/src/modules/backup.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`.
