---
created_at: 2026-12-21T20:50:09Z
updated_at: 2026-12-21T20:50:09Z
created_by: claude (opus-5.5) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Backup heap crash fix plan

## Goal

Creating a database backup must not exhaust Node's heap, whether it starts from the portal or the weekly flow. Existing backup ZIPs and the restore process must keep working.

## Incident history

This is a repeat failure. The remedy was first written down on August 10 and has not been implemented in either exporter.

| Date (2026) | Process | Link to backup |
|---|---|---|
| August 10 (report date) | db-manager | Confirmed: backup exhausted the heap |
| October 8 | API | Strong: crash 55 seconds after backup start |
| November 18 | API | Strong: crash 51 seconds after backup start |
| December 21 | API | Strong: crash 31 seconds after backup start |

- The December 14 review counted nine API heap crashes from May 21 to November 26. December 21 makes ten.
- Three of those ten are linked to backups.
- July 1 and November 26 point to large article requests instead. The December 14 review does not link May 21, July 2, or July 3 to backups.
- This plan fixes backup crashes only.

Sources:

- `docs/20260810_NewsNexus12_database_backup_memory_fix.md`
- `docs/20261214_NewsNexus12_Backup_And_API_Crash_Review.md`
- `docs/20261214_november_26_api_crash_incident_report_v01.md`
- `docs/20261221_api_backup_heap_crash_incident_report_v01.md`
- `docs/archive/202607/20260701_CLAUDE_API_OOM_FAILURE_REPORT.md`

## Cause in the current code

There are two separate exporters with the same flaw. Each loads a whole table, then builds the whole CSV as one string.

- `api/src/modules/adminDb.ts`: used by the portal backup button and by `DELETE /admin-db/the-entire-database`.
- `db-manager/src/modules/backup.ts`: used by the CLI and by phase 2 of the weekly flow.

Fixing only the API would leave the weekly flow exposed.

## Approach

Fix the db-manager exporter once, then have the API use it. The API already imports `importZipFileToDatabase` from db-manager, so this follows an existing pattern.

### 1. Batched export in db-manager

- Read each table in batches of 5,000 rows, ordered by `id`, using `id > last id` rather than offsets. All 32 model files use an integer `id` primary key.
- Set the batch size once, as `BACKUP_BATCH_SIZE = 5000` in `db-manager/src/modules/backup.ts`. The API and weekly flow both pick it up from there.
- Convert one batch at a time and append it to that table's CSV. Wait for each write before reading the next batch.
- Take the column list from the first row. Write the header once.
- Update the row count, byte size, and SHA-256 for the manifest as each batch is written.
- Keep the ZIP layout, CSV filenames, manifest version, and success output unchanged. The weekly flow checks that output.

A small local check with json2csv 5.0.7 produced identical text for batched and whole-table CSV. It covered dates, quotes, line breaks, nulls, and JSON.

### 2. One consistent snapshot

- Run all reads in one read-only `REPEATABLE READ` transaction, so rows written mid-backup cannot leave tables out of step.
- End the transaction before creating the ZIP, to keep it short.

### 3. API uses the shared exporter

- Export `createDatabaseBackupZipFile` from `db-manager/src/lib.ts`.
- Add an optional filename suffix, needed for `_last_before_db_delete`.
- Reduce `api/src/modules/adminDb.ts` to a thin wrapper that still returns the ZIP path. Routes and portal responses stay the same.
- API backups gain the manifest and failure cleanup that db-manager already has.

### 4. One backup at a time in the API

- If a backup is already running, return HTTP 409 with a clear message.
- The current limiter allows 20 requests per minute, so it does not prevent overlap.
- This guard covers the API process only, not a weekly-flow backup running at the same time.

### 5. Progress logging

- Log each table's start and finish with row count, bytes, elapsed time, and heap used.
- If a crash happens again, the log will name the table.
- Log the total time for every backup, split into export time and ZIP time, with total rows, ZIP size, and batch size. Log the elapsed time on failure too.
- These totals are the reference point for deciding whether 5,000 is too slow. No batch-size timing comparison is planned for now.

### 6. Limited API restarts

This is a server configuration change to `newsnexus12-api.service`, made separately from the code change. It shortens outages but does not fix the memory problem.

- Settings: `Restart=on-failure`, `RestartSec=10`, `StartLimitIntervalSec=1h`, `StartLimitBurst=3`.
- The API can start at most three times within one hour. Manual starts count toward the three.
- Once the limit is reached, the API stays down until the operator runs `systemctl reset-failed` and starts it.
- The one-hour window catches slow crash loops, which the usual systemd default of five starts in 10 seconds would miss.
- A restart does not rerun the backup that caused the crash.
- This applies to the API service only. The weekly flow service keeps `Restart=no`, as `ops/AGENTS.md` requires.

## Tests

- Multiple batches produce one header, every row, and stable order.
- Batched CSV matches whole-table CSV, including a table that is an exact multiple of the batch size.
- Manifest counts, sizes, and hashes match the files.
- A failure partway through removes the temporary directory and partial ZIP.
- All reads use the same transaction.
- The completion log includes the total backup time.
- A second API backup request returns 409, and the guard clears after success and failure.
- Existing db-manager, API, and ops tests and builds pass.

## Validation before production

1. On `nws-nn12dev`, load production-sized data, including about 1.3 million `ArticleDuplicateAnalyses` rows.
2. Run the backup with a deliberately small heap, such as `--max-old-space-size=512`. It should finish with heap use staying roughly flat as tables grow.
3. Run it through the API while making normal article requests.
4. Check the ZIP with `unzip -t`, then run the db-manager dry-run import and compare row counts with the manifest.
5. Apply the restart settings on `nws-nn12dev` and force repeated API failures. Confirm that systemd stops after three starts and that the reset step restores service.

## Rollout

1. Until this is deployed, do not use the portal backup button in production. The CLI has the same flaw, so it is not a safe substitute.
2. Build in order: db-models, db-manager, api. Then restart the API.
3. Run one supervised production backup and validate it.
4. Apply the restart settings to the production API service, run `systemctl daemon-reload`, and confirm them with `systemctl show`.
5. After the backup in step 3 is validated, the operator can remove the incomplete `db_backup_202612211631449` directory.

## Risks

- Phase 2 of the weekly flow uses this exporter, so its output must not change.
- The snapshot stays open during export. It does not block normal reads or writes, but it delays Postgres cleanup and could block schema changes.
- The API still does the CSV work, so other requests may slow slightly. Batching allows them to run in between.

## Out of scope

- The November 26 article-summary problem and other article endpoint memory use. The operator deferred this to a later plan, so API heap crashes from large article requests remain possible.
- Proxy trust warnings.
- `GET /admin-db/table/:tableName`, which also loads a whole table without a limit. It could cause a similar crash on a large table.

## Open Questions

Both questions from v01 are answered. None remain open.

### 1. API restart policy

Should the API restart automatically, but stop after three starts within one hour?

#### Operator Response

Yes. Allow restarts with the three-start limit. See section 6 of the approach.

### 2. Article endpoint follow-up

Should the November 26 article-summary problem get its own plan after this one?

#### Operator Response

Yes. Defer it to a later plan. It is out of scope here.
