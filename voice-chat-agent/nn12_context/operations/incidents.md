---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:18:17Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Recorded incidents

Inspected commit `7158c0355066` · Built 2026-12-19 UTC

Retained production journals show nine API heap-exhaustion crashes between May and November 2026. Two of them, October 8 and November 18, followed portal-triggered backups by under a minute and left unfinished backup folders with no ZIP. The November 26 crash was the same failure class but had no backup start; six overlapping summary requests were a plausible trigger. An August report describes a separate heap failure in db-manager while exporting a large table.

| Date (2026) | Linked cause | Evidence strength |
| --- | --- | --- |
| May 21; July 1 (two), 2, 3 (two) | Not established | Heap-exhaustion entries only |
| October 8, 19:39:59 UTC | Portal backup started 55 s earlier | Strong link |
| November 18, 18:05:55 UTC | Portal backup started 51 s earlier | Strong link |
| November 26, 13:56:26 UTC | Overlapping article-summary requests | Plausible, no backup logged |

- November: the supplied evidence establishes process failure. Exact allocation, initiating client and recovery time were unknown.
- Backup batching should prevent the backup-linked crashes but cannot be claimed to prevent November 26.
- August: the report attributed backup pressure to loading a whole table and building its CSV in memory. Its batch-export recommendations describe proposed changes.

Sources: `voice-chat-agent/reference_docs/20261214_NewsNexus12_Backup_And_API_Crash_Review.md`, `docs/20261214_november_26_api_crash_incident_report_v01.md`, `docs/archive/202608/20260810_NewsNexus12_database_backup_memory_fix.md`.
