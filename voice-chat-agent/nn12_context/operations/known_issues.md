---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:36:27Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Known gaps

Inspected commit `e2a89743886b` · Built 2026-12-19 UTC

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

## From the nn12prod snapshot, 2026-12-19 UTC

- ArticleDuplicateAnalyses occupies 214 MB on disk with 0 rows, likely space not reclaimed after deletes. Not investigated.
- About 326 MiB of swap was in use while the weekly flow was running.
- The running API's environment and exact Node binary could not be read without elevated access, so its live heap limit is inferred from configuration, not measured.
- Dev's database size has never been recorded, so data-volume parity rests on backup ZIP sizes.

Sources: `api/src/modules/adminDb.ts`, `docs/_CANONICAL_RULES.md`, `worker-python/src/main.py`, `api/src/config/env.ts`, `db-manager/src/modules/backup.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`, `voice-chat-agent/server_snapshots/nn12prod.md`.
