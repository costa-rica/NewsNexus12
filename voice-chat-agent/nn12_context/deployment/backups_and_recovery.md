---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-21T23:59:00Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Backup and restore

Inspected commit `29909e39497d` · Built 2026-12-21 UTC

Two triggers create backups, and since December 21 both use the same exporter in db-manager. The portal's backup button runs it inside the API process; weekly phase 2 runs it through the db-manager CLI. It reads each table 5,000 rows at a time inside one read-only snapshot and appends each batch to the table's CSV, so memory stays bounded instead of growing with the largest table. The API allows one backup at a time and answers a second request with 409. A restore reads the CSVs in model order after rebuilding the target schema, and its dry run now checks restored row counts against the backup's manifest.

| Path | Trigger | Export code | Batched |
| --- | --- | --- | --- |
| API | Portal admin backup page → `GET /admin-db/create-database-backup` | `api/src/modules/adminDb.ts` calls db-manager's exporter | Yes, 5,000 rows per batch |
| db-manager | Weekly flow 02 phase 2, or `--create_backup` | `db-manager/src/modules/backup.ts` | Yes, 5,000 rows per batch |
| Restore | `--zip_file` (with `--dry_run` to validate) | `db-manager/src/modules/zipImport.ts` | Yes, 1,000 rows per batch |

Each backup logs one line per table (rows, bytes, elapsed time, heap used) and a final `Backup timing:` line with total, export and ZIP times. The restore prints progress after about 1,000 rows and then every 100,000.

1. Identify the completed archive and timestamp. Inspect archive integrity and use --zip_file with --dry_run for validation.
2. For an authorized restore, confirm the intended target database before running the CLI with --zip_file. Real import replaces the schema and loads the CSVs.
3. Check imported tables, skipped files and resulting counts. Snapshot the latest completed backup age separately for each host.

## nn12dev observed 2026-12-18 UTC

- The newest local backup is still from 2026-11-09, about 39 days old: 93.6 MB zipped, 27 CSV tables. It passed a read-only ZIP integrity check. No restore was tested.
- The db-manager timer is enabled but inactive, scheduled daily at 23:00 with no next trigger. The cause was not established.
- Before the fix, the compiled code loaded whole tables. On December 21 the dev API crashed on a backup with the old exporter, then completed one after the batched branch was deployed.

## nn12prod observed 2026-12-21 UTC

- The batched exporter was deployed and one portal backup completed: 1,895,266 rows in about 113 seconds (66 s export, 45 s ZIP), producing a 294.9 MB ZIP. Heap samples per table were 57–320 MB.
- AI Approver kept running and saving results during the API restart and the backup.
- The archive's CRCs and a restore dry run were not checked on prod.

## nn12prod observed 2026-12-19 UTC (before the fix)

- The API and db-manager write to the same backup directory. It holds three ZIPs; the newest is `db_backup_202612181300285.zip` from the December 18 weekly run, about one day old: 282.6 MB zipped, 920 MB of CSV unzipped, 27 CSV tables. Only its file listing was read; CRCs and restore were not tested.
- That backup was made by db-manager, which runs in its own process, so it did not load data into the API's memory.
- Portal backups then ran whole-table exports inside the API process.

Sources: `api/src/modules/adminDb.ts`, `db-manager/src/modules/dryRunValidator.ts`, `api/src/routes/adminDb.ts`, `portal/src/app/(dashboard)/admin-database/backup/page.tsx`, `ops/src/weekly-flow-02/phases/02_createDatabaseBackup.ts`, `db-manager/src/modules/backup.ts`, `db-manager/src/modules/zipImport.ts`, `db-manager/src/index.ts`, `voice-chat-agent/server_snapshots/nn12dev.md`, `voice-chat-agent/server_snapshots/nn12prod.md`.
