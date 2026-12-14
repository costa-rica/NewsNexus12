---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:50:05Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Known gaps

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The canon’s Flask description has drifted from the FastAPI entry point. The API port also differs between the canon’s development note and the current source fallback. Production runtime values need a dated snapshot.

- For Python routing, use worker-python/src/main.py.
- For API port fallback, use api/src/config/env.ts. For live ports, ask the host agent.
- Backup memory pressure remains worth investigating: the current exporter still calls findAll per table. The Mac cannot establish current production memory usage or backup success.

## From the nn12dev snapshot, 2026-12-14 UTC

- The four runtime services are disabled at boot. A reboot would leave them stopped.
- The newest nn12dev backup is about 35 days old, and the db-manager timer has no next trigger.
- The weekly-flow-02 timer is not installed on nn12dev.
- The code running in each process is not proven to match the checkout commit.
- Whether these are intentional for a dev host is an open question for Nick.

Sources: `docs/_CANONICAL_RULES.md`, `worker-python/src/main.py`, `api/src/config/env.ts`, `db-manager/src/modules/backup.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`.
