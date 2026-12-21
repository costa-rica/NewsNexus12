---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-21T23:59:00Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Database manager

Inspected commit `29909e39497d` · Built 2026-12-21 UTC

This CLI maintains the database independently of the HTTP services. It can export a backup, inspect a restore archive and clean selected articles. A real ZIP import rebuilds the target schema.

| Option | Purpose |
| --- | --- |
| --create_backup | Export table CSVs to ZIP |
| --delete_articles | Age-based cleanup |
| --delete_articles_no_state | Clean articles without assigned states |
| --delete_articles_retired_sources | Clean articles from retired sources |
| --zip_file with --dry_run | Validate archive before restore |

The backup export reads each table in batches of 5,000 rows inside one read-only snapshot and appends each batch to its CSV. The API imports the same exporter, so portal and weekly backups share one code path. The ZIP import batches 1,000 rows at a time, and `--dry_run` now compares restored row counts with the backup's manifest. Test setup refuses to drop any database whose name does not start with `newsnexus_test_`.

Sources: `db-manager/src/modules/backup.ts`, `db-manager/src/modules/dryRunValidator.ts`, `db-manager/tests/globalSetup.js`, `db-manager/src/index.ts`, `db-manager/src/modules/cli.ts`, `db-manager/src/modules/zipImport.ts`.
