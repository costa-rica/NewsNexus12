---
created_at: 2026-12-21T21:11:11Z
updated_at: 2026-12-21T21:11:11Z
created_by: claude (opus-5.5) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Backup heap crash fix todo

Implements `docs/20261221_backup_heap_crash_fix_plan_v03.md` on branch `dev_47_backup_heap_crash_fix`. Section numbers below refer to that plan.

## Changes from v01

Both concerns in `docs/20261221_backup_heap_crash_fix_todo_v01_assessment_codex.md` were checked and are valid.

- Phase 2 sets the snapshot to read-only with its own SQL statement. A check against local Postgres showed that Sequelize's `readOnly: true` leaves `transaction_read_only` off.
- Phase 2 also fixes the status summary that runs after every CLI backup. It loads all protected article IDs into memory.
- Phase 5 tests the status summary at scale.

## Working rules

- Phases 1 to 5 are code work on the Mac. Phases 6 and 7 are server work and need the operator's go-ahead.
- Run commands from the repository root unless a task says otherwise.
- Finish a phase by running its checks, fixing failures, checking off the tasks, and committing. Follow the commit rules in the root `AGENTS.md`.
- Do not change the ZIP layout, CSV filenames, manifest version, or the `database_backup_created` output line.
- Do not change the real import (`importZipFileToDatabase`) or any article endpoint.

## Phase 1: Prepare

- [x] Confirm the branch is `dev_47_backup_heap_crash_fix`.
- [x] Commit the plan versions, the v02 assessment, the todo versions, and the todo v01 assessment.
- [x] Get the API tests to start. With operator approval, the owner of the local `newsnexus_test_api` database was changed from `nick` to `newsnexus_boot` on December 21.
- [x] Record the starting `npm test` results. On December 21, all tests passed: db-manager 234, api 159, ops 245.

## Phase 2: Batched export in db-manager

Covers sections 1, 2, 3, and 7. Export changes are in `db-manager/src/modules/backup.ts`. The status change is in `db-manager/src/modules/status.ts`.

### Options and constant

- [ ] Add and export `BACKUP_BATCH_SIZE = 5000`.
- [ ] Change the signature to `createDatabaseBackupZipFile({ suffix = "", batchSize = BACKUP_BATCH_SIZE } = {})`. The CLI call without arguments must keep working. `batchSize` exists so tests can use small batches. Reject values that are not positive integers.

### Reserve files for each run

- [ ] Create the backup root with `recursive: true`, then the run directory without it.
- [ ] If the run directory exists (`EEXIST`), or the matching ZIP exists, wait at least 100 ms and retry with a fresh timestamp. If only the ZIP exists, first remove the empty directory this run just made.
- [ ] After five failed tries, throw a clear error. Rethrow any other file system error at once.
- [ ] Name files `db_backup_<15 digit timestamp><suffix>`, as today.
- [ ] Open the ZIP with the `wx` flag. Record that this run owns it only after it opens.
- [ ] In failure cleanup, remove the directory only if this run reserved it, and the ZIP only if this run opened it.

### Read in batches from one snapshot

- [ ] Wrap all table reads in one `sequelize.transaction` with `isolationLevel: REPEATABLE_READ`. Use `sequelize` from `@newsnexus/db-models`.
- [ ] As the first statement in the callback, run `SET TRANSACTION READ ONLY` through that same transaction. Do not rely on Sequelize's `readOnly` option.
- [ ] For each model, call `findAll` with `raw: true`, `where: { id: { [Op.gt]: lastId } }`, `order: [["id", "ASC"]]`, `limit: batchSize`, and the transaction. Omit `where` on the first batch.
- [ ] Stop when a batch has fewer rows than `batchSize`. A table that is an exact multiple of the batch size needs one extra, empty read.
- [ ] Throw an error naming the table if the last `id` in a batch is missing or did not increase. This prevents an endless loop.
- [ ] Process tables one at a time. Do not collect batches in an array.
- [ ] Let the transaction finish before writing the manifest and starting the ZIP.

### Write each batch

- [ ] Take `fields` from the first row and pass them to every json2csv `Parser`. Use `header: false` after the first batch.
- [ ] Put one `\n` before every batch except the first, with no newline at the end of the file. This matches today's output.
- [ ] Append with a file handle and await each write. Close the handle in a `finally` block.
- [ ] Update the row count, byte count, and SHA-256 from the same buffer that is written.
- [ ] Keep today's handling of empty tables: no CSV, and a manifest entry with zero rows and null file details.
- [ ] Keep the "No data found in any tables" error and its cleanup.

### Logging

- [ ] Log each table's start, then its finish with rows, bytes, elapsed milliseconds, and heap used in MB.
- [ ] Log one completion line with total, export, and ZIP milliseconds, plus total rows, ZIP bytes, and batch size.
- [ ] Include elapsed milliseconds in the failure log.
- [ ] Write these through the logger only. Standard output carries the result line that the weekly flow reads.

### Status summary after a backup

`--create_backup` ends by calling `getDatabaseStatus()`. A heap crash there would fail the weekly flow's backup phase even though the ZIP is complete.

- [ ] In `getDatabaseStatus()`, remove the two `findAll` calls and the ID set. Count deletable articles in SQL with two `NOT EXISTS` checks, on `ArticleIsRelevants` and `ArticleApproveds`.
- [ ] Keep today's meaning: any row in either table protects the article, whatever its `isRelevant` or `isApproved` value.
- [ ] Keep every returned field, the log summary, and the exit code 1 when the status step fails.
- [ ] Do not change `deleteArticles.ts`. It uses the same ID-loading pattern, but that is separate work.

### Tests in `db-manager/tests/modules/backup.test.ts`

- [ ] Add a `sequelize.transaction` mock that runs its callback. Give every mocked row an `id`, since some current fixtures have none.
- [ ] Multiple batches give one header, every row, and ascending `id` order.
- [ ] Batched output is identical to whole-table json2csv output. Cover dates, quotes, line breaks, nulls, JSON, and an exact multiple of the batch size.
- [ ] Manifest row counts, sizes, and hashes match the files in the ZIP.
- [ ] `SET TRANSACTION READ ONLY` runs before the first `findAll`, and both use the same transaction. The isolation level is `REPEATABLE_READ`.
- [ ] A failure in a later batch leaves no directory or ZIP behind.
- [ ] A missing or repeated `id` fails with the table name.
- [ ] Two simultaneous exports with the same first timestamp produce two intact ZIPs, each matching its manifest.
- [ ] A run that fails after a collision leaves the other run's files untouched.
- [ ] The suffix appears in the ZIP name.
- [ ] The completion log includes total time, and the failure log includes elapsed time.

### Tests for the status summary

- [ ] Update the mocks in `db-manager/tests/modules/status.test.ts`, and confirm no protected IDs are loaded.
- [ ] Add a test against the `newsnexus_test_db_manager` database that the test setup creates. Mocks cannot prove the SQL is right.
- [ ] Cover old and recent articles, both `isRelevant` values, both `isApproved` values, an article in both tables, and an unprotected article. The deletable count must match the current rules.
- [ ] The existing exit code tests in `indexRouting.test.ts` still pass unchanged.

### Checks

- [ ] `npm test --workspace @newsnexus/db-manager`
- [ ] `npm run build --workspace @newsnexus/db-manager`
- [ ] `npm test --workspace newsnexus12-ops`, to confirm the weekly flow still accepts the output.
- [ ] Commit phase 2.

## Phase 3: Restore check in the dry run

Covers section 4. Work in `db-manager/src/modules/dryRunValidator.ts`.

- [ ] Read `manifest.json` from the ZIP. If it is missing, report "counts not verified" and keep the existing result.
- [ ] If the manifest is present but cannot be read, or its version is not 1, fail the dry run.
- [ ] Run the count check only after the import child exits successfully, and before the scratch database is dropped.
- [ ] Call `initModels()` in the validator before looking up tables. `db-manager/src/index.ts` returns from the ZIP dry run before it calls `initModels()`.
- [ ] Open a separate Sequelize connection to the scratch database using the same `PG_` settings, including `PG_SSL`. Never count through the shared `sequelize`, because it points at the live database.
- [ ] Get each table name from the model's `getTableName()`. It returns an object with `tableName` and `schema`, not a string. Quote both names.
- [ ] Run `SELECT COUNT(*)` for every manifest model, including those with zero rows. Convert the returned string to a number.
- [ ] Treat a manifest model with no matching db-models export as a mismatch.
- [ ] Add the check result and any mismatches to `DryRunResult`, and print model, expected count, and actual count for each mismatch.
- [ ] Set `success` to false on any mismatch or query error. The CLI already turns that into exit code 1.
- [ ] Close the scratch connection in a `finally` block before `dropdb`, which fails while a connection is open.

### Tests in a new `db-manager/tests/modules/dryRunValidator.test.ts`

- [ ] Matching counts pass, including an empty table.
- [ ] A short table fails even though the import child exits with 0.
- [ ] An unknown model, a query error, and an unreadable manifest each fail.
- [ ] A ZIP without a manifest keeps the import's result and reports counts as not verified.
- [ ] The scratch connection closes before the database is dropped, on success and on failure.
- [ ] Count queries use the scratch database name, not `PG_DATABASE`.

### Checks

- [ ] `npm test --workspace @newsnexus/db-manager`
- [ ] `npm run build --workspace @newsnexus/db-manager`
- [ ] Commit phase 3.

## Phase 4: API uses the shared exporter

Covers sections 5 and 6.

- [ ] Export `createDatabaseBackupZipFile` from `db-manager/src/lib.ts`, then rebuild db-manager. The API loads the compiled `dist/lib.js`.
- [ ] Replace the exporter in `api/src/modules/adminDb.ts` with a wrapper. Keep its name, its `suffix = ""` parameter, and its string return value, taken from `backupPath`.
- [ ] Remove the table reading, CSV, and ZIP code from that file. Keep `json2csv` and `archiver` in `api/package.json`, because `api/src/modules/reports.ts` uses them.
- [ ] Add a module-level "backup running" flag. Set it before the first await and clear it in `finally`.
- [ ] When the flag is set, throw an error with `code: "BACKUP_IN_PROGRESS"`.
- [ ] In `api/src/routes/adminDb.ts`, return HTTP 409 for that code from both `GET /create-database-backup` and `DELETE /the-entire-database`. Use `{ result: false, message: "A database backup is already running." }`. Leave other errors as HTTP 500.
- [ ] Confirm `DELETE /the-entire-database` deletes nothing when its backup fails or is refused.

### Tests

- [ ] Rewrite `api/tests/modules/adminDb.module.test.ts` to mock `@newsnexus/db-manager`. Table export behavior is now tested in db-manager.
- [ ] The wrapper passes the suffix and returns the ZIP path.
- [ ] A second call during a running backup is refused. A new call works after both success and failure.
- [ ] In `api/tests/admin/adminDb.routes.test.ts`, both routes return 409 for `BACKUP_IN_PROGRESS`, and ordinary errors still return 500.

### Documentation

- [ ] Update `docs/api-documentation/endpoints/admin-db.md`: the 409 response, batched export, manifest, and actual filename format.
- [ ] Update `db-manager/AGENTS.md` and `db-manager/README.md`: batched export, `BACKUP_BATCH_SIZE`, timing logs, and the dry-run count check. Correct the test count in `db-manager/AGENTS.md` and in `docs/_CANONICAL_RULES.md`.

### Checks

- [ ] `npm test --workspace newsnexus12api`
- [ ] `npm run build:backend`
- [ ] Commit phase 4.

## Phase 5: Local check with real Postgres

Use new, disposable databases only. Never run `--drop_db` or `--zip_file` without `--dry_run` in this phase.

- [ ] Create a new database named `newsnexus_backup_heap_test` and an empty temporary backup folder.
- [ ] Set `PG_DATABASE` and `PATH_DB_BACKUPS` on the command line for every step. Confirm the `database target:` line names the test database before continuing.
- [ ] Create the schema with `initModels()` and `sequelize.sync()`. Add articles, then about 1.6 million generated `ArticleDuplicateAnalyses` rows.
- [ ] Add enough long `ArticleContents02` rows to make a CSV of roughly 400 MB.
- [ ] Add at least 300,000 rows each to `ArticleIsRelevants` and `ArticleApproveds`, with some articles in both.
- [ ] Run the compiled backup from `db-manager` with `node --max-old-space-size=512 dist/index.js --create_backup`. It must exit with code 0 and print exactly one `database_backup_created` line, including the status step.
- [ ] Inside the export transaction, confirm that `SHOW transaction_read_only` returns `on` and `SHOW transaction_isolation` returns `repeatable read`. Use a temporary check and do not commit it.
- [ ] Record the total time and each table's heap figure from the log. Heap use should stay roughly flat as the row count grows.
- [ ] Run `unzip -t` on the ZIP, then the dry run. Every table count must match.
- [ ] Make a copy of the ZIP in which one CSV repeats a primary key in place of another row. The dry run must fail and name that table.
- [ ] Delete the test database, temporary folder, and test ZIPs that this phase created.
- [ ] Note the results below this task and commit phase 5.

## Phase 6: Validate on `nws-nn12dev`

Operator go-ahead required. The API service there was down when last reported on December 21.

- [ ] Deploy the branch: build db-models, db-manager, then api, and restart the API.
- [ ] Count the rows in `ArticleDuplicateAnalyses`. If the weekly flow has cleared the table, tell the operator before continuing.
- [ ] Check free disk space for the CSV files, the ZIP, and the scratch database.
- [ ] Run a db-manager backup with `--max-old-space-size=512`. Record the total time and heap figures.
- [ ] Run a backup from the portal while making normal article requests. Confirm the API stays up and a second request returns 409.
- [ ] Run one more backup while the deduper is writing rows.
- [ ] Check each ZIP with `unzip -t` and the dry run. Every table count must match.
- [ ] Add the restart settings from section 8 to `newsnexus12-api.service` as a systemd drop-in. `StartLimitIntervalSec` and `StartLimitBurst` go under `[Unit]`. `Restart` and `RestartSec` go under `[Service]`.
- [ ] Run `systemctl daemon-reload` and confirm the values with `systemctl show`.
- [ ] Force repeated failures with `systemctl kill --signal=ABRT`. Confirm the service stops after three starts within the hour, then recover it with `reset-failed` and a start.
- [ ] Write a short validation report in `docs/` and commit it.

## Phase 7: Production rollout

Operator go-ahead required after the phase 6 report. Do not use the portal backup button or `--create_backup` in production before this phase.

- [ ] Merge the branch to `main` when the operator approves.
- [ ] Confirm that no weekly flow run is active and that disk space is sufficient.
- [ ] Deploy: build db-models, db-manager, then api, and restart the API.
- [ ] Run one supervised backup. Record its total time as the reference point for later comparison.
- [ ] Check the ZIP with `unzip -t` and the dry run. Every table count must match.
- [ ] Apply the restart settings, run `systemctl daemon-reload`, and confirm them with `systemctl show`.
- [ ] Ask the operator before removing the incomplete `db_backup_202612211631449` directory.
- [ ] Remind the operator that the November 26 article-summary problem still needs its own plan.
