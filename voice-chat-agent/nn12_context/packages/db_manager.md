---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-18T19:02:38Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Database manager

Inspected commit `605f45b1e9e8` · Built 2026-12-18 UTC

This CLI maintains the database independently of the HTTP services. It can export a backup, inspect a restore archive and clean selected articles. A real ZIP import rebuilds the target schema.

| Option | Purpose |
| --- | --- |
| --create_backup | Export table CSVs to ZIP |
| --delete_articles | Age-based cleanup |
| --delete_articles_no_state | Clean articles without assigned states |
| --delete_articles_retired_sources | Clean articles from retired sources |
| --zip_file with --dry_run | Validate archive before restore |

The backup export loads each whole table and builds one CSV string per table; it does not batch. The ZIP import does batch, 1,000 rows at a time, and logs progress after about 1,000 rows and then every 100,000. The portal does not use db-manager for backups; it uses the API's own exporter.

Sources: `db-manager/src/modules/backup.ts`, `db-manager/src/index.ts`, `db-manager/src/modules/cli.ts`, `db-manager/src/modules/zipImport.ts`.
