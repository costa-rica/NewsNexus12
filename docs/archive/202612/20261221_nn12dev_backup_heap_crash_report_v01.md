---
created_at: 2026-12-21T20:58:39Z
updated_at: 2026-12-21T20:58:39Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12dev
---

# nn12dev backup heap crash — December 21, 2026

## Finding

- Confirmed: the API crashed through V8 JavaScript heap exhaustion, matching the failure class in [the earlier production incident](20261221_api_backup_heap_crash_incident_report_v01.md).
- Strongest trigger: the API backup exporter still materializes entire tables and CSV strings in memory. The newly populated duplicate-analysis table is the leading suspect in this attempt, not a conclusively identified failing allocation.
- Bounded database reads plus streamed CSV output are the appropriate fix direction. They are expected to remove this whole-table memory bottleneck, but have not been implemented or proven by this investigation.

## Observed evidence

Host: `nws-nn12dev`. Read-only inspection: approximately 20:57–20:59 UTC. All timeline entries below are December 21, 2026, UTC.

| Time | Evidence |
|---|---|
| 20:26:21 | Earlier API backup starts. |
| 20:28:03 | Earlier request returns HTTP 200; application log records completed ZIP. |
| 20:29:09 | Deduper job `0016`, report `427`, starts. |
| 20:51:07 | Second API backup starts; application log records its staging directory. |
| 20:51:46 | Latest observed CSV modification: `ArticleContents02.csv`. |
| 20:52:11 | API PID `20420` reports `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`. |
| 20:53:58 | systemd records `code=dumped`, `status=6/ABRT`, result `core-dump`. |
| 20:58:38 | Duplicate-analysis rows continue receiving updates independently of the failed API. |

- Final GC diagnostics show approximately 2,040 MB of used JavaScript heap. This is not a measurement of total process RSS or a kernel OOM kill.
- At inspection, `newsnexus12-api.service` was failed, with `Restart=no`, `MemoryMax=infinity`, and `MemoryHigh=infinity`. It was not restarted by this investigation.
- Deduper remained `running`, with no queue failure reason. A read-only query found `1,586,823` rows in physical table `ArticleDuplicateAnalyses`.
- The second backup occurred while deduper was still running, not after its completion. Concurrent writes also leave backup snapshot consistency unresolved.

## Backup artifacts and comparison

Directory root: `/home/limited_user/project_resources/NewsNexus12/db_backups/`.

- Earlier backup: `db_backup_202612212026214.zip`, 283,138,540 bytes; ZIP directory is readable, with 27 entries and no `ArticleDuplicateAnalysis.csv`. CRC/restorability were not tested here.
- Failed attempt: staging directory `db_backup_202612212051070`; no matching ZIP exists. Treat it as incomplete, not a recovery backup.
- Six CSV files remain: AI prompt versions, AI runs, AI predictions, articles, approved articles, and `ArticleContents02.csv` (439,369,062 bytes). No duplicate-analysis CSV was written.
- The compiled model exports place `ArticleDuplicateAnalysis` immediately after `ArticleContents02`. Together with the completed contents CSV and enlarged duplicate table, this strongly implicates the duplicate export. No per-table start log or heap dump proves the exact failing read/serialization.
- The earlier production report likewise records fatal V8 heap exhaustion, unbounded backup export, and an unfinished staging directory without a ZIP. Its last observed CSV was different; the same failure class does not establish an identical failing table.

## Would batching fix it?

Yes as a targeted design correction, but not yet a verified fix:

1. Replace unbounded `findAll({ raw: true })` with bounded, stable primary-key batches or a database cursor.
2. Serialize and write each batch incrementally, honor stream backpressure, and release it before reading more. Preserve one CSV header, escaping, column order, and restore compatibility.
3. Do not concatenate batches into a whole-table array/string or process many large tables concurrently. Row batches must also account for unusually large text fields.
4. Validate bounded memory with the populated duplicate table, then verify ZIP integrity, CSV/database row counts, and restoration in an isolated test database. Define cross-table snapshot consistency separately.

Streaming ZIP compression alone is insufficient: this implementation starts ZIP creation only after whole-table CSV export. Increasing the heap limit may delay failure but does not remove the unbounded allocation pattern. No batching implementation or validation was performed here, so guaranteed success would be an overclaim.

## Evidence references and scope

- `journalctl -u newsnexus12-api.service`, scoped from 20:20 UTC through inspection: successful first backup, fatal GC/OOM diagnostics, and systemd exit.
- `/home/limited_user/logs/NewsNexus12API.log`: both backup starts, first completion, and second staging path.
- [`api/src/modules/adminDb.ts:52–64`](../api/src/modules/adminDb.ts#L52-L64): unrestricted table read and whole-CSV parse/write; lines 74–85 begin later ZIP creation.
- Host-local `api/dist/modules/adminDb.js:78–107` confirms the same pattern. `db-models/dist/models/_index.js:18–21` establishes the relevant export order.
- Service launches `/usr/bin/node dist/server.js` from the API checkout as `limited_user`; inspected compiled files predate process startup. Exact incident build SHA remains unverified.
- Investigation was intentionally brief: no crash reproduction, backup creation, core-dump analysis, code fix, build, test, service change, cleanup, or database mutation. Publication changes only this report on `main`; production was not independently re-investigated.
