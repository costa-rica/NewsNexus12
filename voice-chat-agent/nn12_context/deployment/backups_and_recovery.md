---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:50:05Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Backup and restore

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Weekly phase 2 invokes db-manager to create a database backup. The exporter writes per-table CSV files and produces a ZIP under the directory configured by PATH_DB_BACKUPS. A restore reads those CSVs in model order after rebuilding the target schema.

1. Identify the completed archive and timestamp. Inspect archive integrity and use --zip_file with --dry_run for validation.
2. For an authorized restore, confirm the intended target database before running the CLI with --zip_file. Real import replaces the schema and loads the CSVs.
3. Check imported tables, skipped files and resulting counts. Snapshot the latest completed backup age separately for each host.

## nn12dev observed 2026-12-14 UTC

- The newest local backup was from 2026-11-09, about 35 days old. It passed a read-only ZIP integrity check. No restore was tested.
- The db-manager timer is enabled but inactive, with no next trigger. The cause was not established.
- nn12prod backup age has not been observed.

Sources: `db-manager/src/modules/backup.ts`, `db-manager/src/modules/zipImport.ts`, `db-manager/src/index.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`.
