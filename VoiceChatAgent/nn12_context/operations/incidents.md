---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Recorded incidents

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The November 26 production API crash ended with Node exhausting its heap. Six summary requests started in the preceding 42 seconds and their overlap was a plausible trigger. An August report describes a separate heap failure in db-manager while exporting a large table.

- November: the supplied evidence establishes process failure. Exact allocation, initiating client and recovery time were unknown.
- August: the report attributed backup pressure to loading a whole table and building its CSV in memory. Its batch-export recommendations describe proposed changes.

Sources: `docs/20261214_november_26_api_crash_incident_report_v01.md`, `docs/20260810_NewsNexus12_database_backup_memory_fix.md`.
