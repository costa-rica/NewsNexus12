---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-21T23:59:00Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Recorded incidents

Inspected commit `29909e39497d` · Built 2026-12-21 UTC

Production journals show ten API heap-exhaustion crashes between May and December 2026. Three followed portal backups: October 8, November 18 and December 21. The backup exporter loaded whole tables into memory; it was replaced on December 21 by a batched exporter, and a production backup then completed without a crash. The November 26 crash had no backup start; overlapping article-summary requests were a plausible trigger, and that problem is still open.

| Date (2026) | Linked cause | Evidence strength |
| --- | --- | --- |
| May 21; July 1 (two), 2, 3 (two) | Not established | Heap-exhaustion entries only |
| October 8, 19:39:59 UTC | Portal backup started 55 s earlier | Strong link |
| November 18, 18:05:55 UTC | Portal backup started 51 s earlier | Strong link |
| November 26, 13:56:26 UTC | Overlapping article-summary requests | Plausible, no backup logged |
| December 21 | Portal backup | Confirmed; fixed the same day |

- November: the supplied evidence establishes process failure. Exact allocation, initiating client and recovery time were unknown.
- Backup crashes: fixed by the batched exporter, verified on dev and prod on December 21. A dev API crash the same day, before the fix was deployed, had the same cause.
- August: db-manager's weekly backup ran out of heap for the same reason. The batched exporter fixes that path too.
- November 26: not fixed. A separate plan is deferred.

Sources: `docs/20261214_november_26_api_crash_incident_report_v01.md`, `docs/archive/202612/20261214_NewsNexus12_Backup_And_API_Crash_Review.md`, `docs/archive/202612/20261221_api_backup_heap_crash_incident_report_v01.md`, `docs/archive/202612/20261221_nn12prod_backup_success_ai_continuity_v01.md`, `docs/archive/202608/20260810_NewsNexus12_database_backup_memory_fix.md`.
