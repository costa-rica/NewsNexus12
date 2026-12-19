---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:36:27Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Backup and restore

Inspected commit `e2a89743886b` · Built 2026-12-19 UTC

Two code paths create backups, and both write per-table CSV files zipped under the directory configured by PATH_DB_BACKUPS. The portal's backup button runs the export inside the API process. Weekly phase 2 invokes db-manager instead. Neither exporter batches: each loads a whole table into memory and builds one CSV string per table, which is why large backups can exhaust the API's heap. A restore reads those CSVs in model order after rebuilding the target schema, and the restore does import in batches.

| Path | Trigger | Export code | Batched |
| --- | --- | --- | --- |
| API | Portal admin backup page → `GET /admin-db/create-database-backup` | `createDatabaseBackupZipFile` in `api/src/modules/adminDb.ts` | No |
| db-manager | Weekly flow 02 phase 2, or `--create_backup` | `db-manager/src/modules/backup.ts` | No |
| Restore | `--zip_file` (with `--dry_run` to validate) | `db-manager/src/modules/zipImport.ts` | Yes, 1,000 rows per batch |

The restore prints progress after about 1,000 rows and then every 100,000. That output belongs to the import, not the export.

1. Identify the completed archive and timestamp. Inspect archive integrity and use --zip_file with --dry_run for validation.
2. For an authorized restore, confirm the intended target database before running the CLI with --zip_file. Real import replaces the schema and loads the CSVs.
3. Check imported tables, skipped files and resulting counts. Snapshot the latest completed backup age separately for each host.

## nn12dev observed 2026-12-18 UTC

- The newest local backup is still from 2026-11-09, about 39 days old: 93.6 MB zipped, 27 CSV tables. It passed a read-only ZIP integrity check. No restore was tested.
- The db-manager timer is enabled but inactive, scheduled daily at 23:00 with no next trigger. The cause was not established.
- The compiled code on disk matches the source: the API's built backup route and exporter, and db-manager's built exporter, both load whole tables. Exact build revision is unknown.

## nn12prod observed 2026-12-19 UTC

- The API and db-manager write to the same backup directory. It holds three ZIPs; the newest is `db_backup_202612181300285.zip` from the December 18 weekly run, about one day old: 282.6 MB zipped, 920 MB of CSV unzipped, 27 CSV tables. Only its file listing was read; CRCs and restore were not tested.
- That backup was made by db-manager, which runs in its own process, so it did not load data into the API's memory.
- The compiled API route and exporter on prod match the source: portal backups run whole-table exports inside the API process.
- Prod data is roughly three times dev's latest backup (282.6 MB vs 93.6 MB zipped), so a prod restore is needed before a dev crash test is meaningful.

Sources: `api/src/modules/adminDb.ts`, `api/src/routes/adminDb.ts`, `portal/src/app/(dashboard)/admin-database/backup/page.tsx`, `ops/src/weekly-flow-02/phases/02_createDatabaseBackup.ts`, `db-manager/src/modules/backup.ts`, `db-manager/src/modules/zipImport.ts`, `db-manager/src/index.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`, `voice-chat-agent/server_snapshots/nn12prod.md`.
