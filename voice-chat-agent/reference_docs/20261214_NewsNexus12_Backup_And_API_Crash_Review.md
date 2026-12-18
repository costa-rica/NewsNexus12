---
created_at: 2026-12-14T16:44:49Z
updated_at: 2026-12-14T16:44:49Z
created_by: hermes (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# NewsNexus12 backup and API crash review

## Findings

- Two API crashes are strongly linked to portal backups: October 8, 2026 at 19:39:59 UTC and November 18 at 18:05:55 UTC. Backup starts preceded them by 55 and 51 seconds. Both left unfinished directories without matching ZIPs.
- Nine API JavaScript heap-exhaustion crashes appear in retained journals: May 21; July 1 (two), July 2, July 3 (two); October 8; November 18; November 26, 2026. This spans approximately six months, not nine proven backup failures.
- November 26 at 13:56:26 UTC was the same failure class, but not a confirmed backup recurrence. No backup start was logged; large article responses and repeated article-table requests preceded the crash. Backup batching alone cannot be claimed to prevent it.

## Straightforward remedy

The [[20260810_NewsNexus12_database_backup_memory_fix|August report]] remains applicable to backups. The deployed API still loads whole tables and converts each into one CSV string. Export bounded batches, write incrementally, and preserve the existing CSV/ZIP restore format. This localized change should prevent that backup-memory failure without architectural redesign; verify with production-sized backup and restore checks.

Evidence: API systemd journal, NewsNexus12API*.log, backup artifacts, and deployed exporter. Counts cover retained evidence only. No operational changes were made.
