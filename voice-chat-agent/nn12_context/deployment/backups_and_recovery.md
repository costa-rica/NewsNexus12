---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Backup and restore

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Weekly phase 2 invokes db-manager to create a database backup. The exporter writes per-table CSV files and produces a ZIP under the directory configured by PATH_DB_BACKUPS. A restore reads those CSVs in model order after rebuilding the target schema.

1. Identify the completed archive and timestamp. Inspect archive integrity and use --zip_file with --dry_run for validation.
2. For an authorized restore, confirm the intended target database before running the CLI with --zip_file. Real import replaces the schema and loads the CSVs.
3. Check imported tables, skipped files and resulting counts. Snapshot the latest completed backup age separately for each host.

Sources: `db-manager/src/modules/backup.ts`, `db-manager/src/modules/zipImport.ts`, `db-manager/src/index.ts`.
