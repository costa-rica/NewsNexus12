---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Database manager

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

This CLI maintains the database independently of the HTTP services. It can export a backup, inspect a restore archive and clean selected articles. A real ZIP import rebuilds the target schema.

| Option | Purpose |
| --- | --- |
| --create_backup | Export table CSVs to ZIP |
| --delete_articles | Age-based cleanup |
| --delete_articles_no_state | Clean articles without assigned states |
| --delete_articles_retired_sources | Clean articles from retired sources |
| --zip_file with --dry_run | Validate archive before restore |

Sources: `db-manager/src/index.ts`, `db-manager/src/modules/cli.ts`, `db-manager/src/modules/zipImport.ts`.
