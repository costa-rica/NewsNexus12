---
created_at: 2026-12-19T16:31:02Z
updated_at: 2026-12-21T23:22:17Z
created_by: hermes (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# nn12prod server snapshot

Historical baseline observed 2026-12-19, 16:28–16:30 UTC · Host `nws-nn12prod` · Environment `nn12prod`

December 21 update: the operator deployed the batched backup branch and completed one production API backup while AI Approver continued persisting results. See the dated addendum below. Earlier revisions, exporter descriptions, archive inventory, and pending-work statements remain historical, not current-state claims.

At the December 19 collection, production's API had no explicit heap override in inspected startup configuration. Installed Node v24.22.3 reported an isolated default V8 heap limit of 2,240 MiB; the database occupied 1,247,992,855 bytes. Inspected compiled backup code then materialized whole tables/CSV strings; the December 21 addendum supersedes that exporter observation.

## Scope and revision

- Service checkout: `/home/limited_user/applications/NewsNexus12`.
- Branch and revision after the initial fast-forward-only pull: `main`, `298b2a3cadbe89e69c9fe4e16868149b674b2cad`.
- The initial working tree was clean; pull reported already up to date.
- The operator explicitly requires work and publication directly on main. This overrides workflow steps that switch to a development branch. No branch switch occurred.
- Configured service account: `limited_user`. Snapshot operator: `nick`, using Hermes.
- This revision identifies the checkout, not the exact compiled-build revision or the modules already loaded by the running API.
- Only this snapshot and the referenced session Markdown are edited. No code, configuration, services, timers, or database data are changed by this task.
- No builds, installs, application-module imports, HTTP requests, jobs, backups, restores, or restore dry runs were invoked. Existing scheduled activity was left alone.
- A standalone Node process executed only the built-in V8 statistics probe. Database inspection used a read-only SQL transaction, not application initialization.

## API heap configuration and host memory

- OS: Ubuntu 24.04.5 LTS. Kernel: Linux 6.8.0-151-generic.
- Configured API startup: `/usr/bin/node dist/server.js`; working directory is the checkout's `api/` folder.
- Unit: `/etc/systemd/system/newsnexus12-api.service`, with no reported drop-ins. It references the API environment file.
- Package start script: `node dist/server.js` (`api/package.json:10`). No intermediate start script is used by the unit.
- Explicit old-space setting: none found in the unit, configured command, package start script, API environment file, or inspected API source. No NODE_OPTIONS or heap-size token was reported by the readable unit or system-manager environment.
- Conclusion: inspected configuration uses the Node default, not an explicit `--max-old-space-size` setting.
- Installed executable `/usr/bin/node`: v24.22.3. npm: 11.19.1. Configured Python interpreter: Python 3.12.3.
- Isolated default probe, with inherited NODE_OPTIONS cleared: 2,348,810,240 bytes = 2,240 MiB total V8 heap limit.
- Unit MemoryMax and MemoryHigh: infinity. Service and parent `system.slice` cgroup `memory.max` both report `max`. The root `memory.max` file is absent; no additional root limit is established by that observation.
- RAM total: 8,327,643,136 bytes, approximately 7.756 GiB.
- RAM available: 5,437,140,992 bytes, approximately 5.064 GiB.
- Swap total: 8,589,930,496 bytes, approximately 8 GiB.
- Swap used: 342,032,384 bytes, approximately 326.19 MiB; free: 8,247,898,112 bytes.
- Root filesystem: 188G total, 46G used, 133G available, 26% used.

### Live-process limits and comparison with dev

- API was active/running, MainPID 255033, active since 2026-12-12 06:59:22 UTC. Readable live command line was `/usr/bin/node dist/server.js`, without heap flags.
- `/proc/255033/environ`, `exe`, and `cwd` were permission-denied. No privileged bypass, debugger, signal, or inspector attachment was attempted.
- Therefore the live inherited NODE_OPTIONS, exact running executable version, loaded module identity, and actual live V8 ceiling remain unverified. The Node version above is the installed executable's version, not a process introspection result.
- The isolated total V8 heap limit is not an explicit old-space setting, process RSS, available RAM, or proof of the running API's exact limit.
- Dev's December 18 snapshot reports Node v24.24.0, no inspected heap override, and the same isolated 2,240 MiB default heap result. Production has essentially the same total RAM and swap capacity; available RAM and swap usage differ at these observation times.
- Configuration evidence does not currently establish a need to add a dev heap override. It also does not prove live-process parity or that a production-sized backup will reproduce the crash. No alignment change is authorized or applied here.

## Database size and largest tables

Observed around 2026-12-19 16:29:43 UTC against the database selected by the API configuration; private connection values are omitted.

- PostgreSQL: 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1).
- `pg_database_size(current_database())`: 1,247,992,855 bytes, approximately 1.162 GiB / 1,190.18 MiB.
- The table inventory covered 32 user tables in the configured schema. Tables below are ranked by `pg_total_relation_size`, including indexes and TOAST, not by estimated rows.
- Each listed row count is an exact `count(*)`, not the potentially stale `pg_stat_user_tables.n_live_tup` estimate.

Largest ten physical relations:

1. `ArticleContents02`: 413,949,952 bytes; 145,751 rows.
2. `ArticleDuplicateAnalyses`: 213,876,736 bytes; 0 rows.
3. `Articles`: 212,033,536 bytes; 304,677 rows.
4. `NewsApiRequests`: 111,763,456 bytes; 194,341 rows.
5. `ArticleEntityWhoCategorizedArticleContracts`: 95,100,928 bytes; 452,375 rows.
6. `ArticleStateContracts02`: 56,786,944 bytes; 183,334 rows.
7. `AiApproverArticlePredictionsV02`: 35,586,048 bytes; 62,893 rows.
8. `ArticleEmbeddings`: 26,124,288 bytes; 11,931 rows.
9. `NewsApiRequestWebsiteDomainContracts`: 23,248,896 bytes; 255,594 rows.
10. `ArticleIsRelevants`: 23,207,936 bytes; 205,019 rows.

Additional exact count selected from the highest estimated-row group: `ArticleReportContracts`, 1,990,656 bytes and 13,013 rows. Other user tables were inventoried for physical size but were not all counted exactly.

### Query safeguards and interpretation

- The connection used the existing service Python interpreter's psycopg library, reading credentials locally without printing them. No application models were imported, synchronized, or initialized.
- Connection options enforced `default_transaction_read_only=on`, a 20-second statement timeout, and a one-second lock timeout. Queries ran inside `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY`; `SHOW transaction_read_only` returned `on`. The transaction was rolled back.
- Queries were limited to version/settings, database/relation sizes, catalog statistics, and selected exact counts. All requested counts succeeded without a timeout.
- A scheduled weekly flow was already active. Counts share a repeatable-read visibility snapshot, but physical sizes and host memory are point-in-time observations and can change independently.
- Physical database size is not CSV payload size or peak JavaScript heap demand. The empty `ArticleDuplicateAnalyses` relation still occupies disk space; no diagnosis or maintenance action was attempted.
- `ArticleEmbedding` is excluded by the existing backup policy (`db-models/dist/models/_backupPolicy.js:7`). Its physical storage contributes to database size but is not an exported CSV workload under that policy.
- These are current production counts, not counts from the latest archive. Dev's existing snapshot contains no matching database-size/count baseline, so data-volume parity is not yet established.

## Services and timers

At collection time:

- `newsnexus12-api.service`: active/running, enabled.
- `newsnexus12-portal.service`: active/running, enabled.
- `newsnexus12-worker-node.service`: active/running, enabled.
- `newsnexus12-worker-python.service`: active/running, enabled.
- `newsnexus12-db-manager.service`: inactive/dead, disabled. This does not rule out CLI backups launched by another service.
- `newsnexus-weekly-flow-02.service`: activating/start, disabled as a standalone unit; an existing scheduled run was in progress.
- `newsnexus-weekly-flow-02.timer`: active/running, enabled. Calendar: Friday 05:00 America/Los_Angeles, persistent. Last trigger: 2026-12-18 13:00:11 UTC; no next trigger displayed while the current activation is running.

No service or timer was started, stopped, restarted, enabled, disabled, or otherwise changed. Active systemd state is not a health check or a claim that the weekly flow has completed successfully.

## Backup route and exporter: Q3/Q4 corroboration

Inspected source checkout: `298b2a3cadbe89e69c9fe4e16868149b674b2cad`. Existing compiled files were inspected directly, without rebuilding or executing them.

- Portal source `portal/src/app/(dashboard)/admin-database/backup/page.tsx:46` requests `/admin-db/create-database-backup` from the API.
- Compiled entry point `api/dist/server.js:45` calls `mountLegacyRouters`. `api/dist/app.js:45–53` checks the legacy-router setting and maps `/admin-db` to `./routes/adminDb`. The current API environment enables legacy routers.
- `api/dist/routes/adminDb.js:63` imports `createDatabaseBackupZipFile` from the API's `../modules/adminDb`; lines 106–109 register GET `/create-database-backup` and call that helper in-process.
- `api/dist/modules/adminDb.js:83–89` calls `findAll({ raw: true })` for an entire model, constructs a full CSV with `Parser.parse(records)`, then writes the CSV string. The source retains the same behavior at `api/src/modules/adminDb.ts:57–64`.
- This is whole-table materialization, not bounded batch export. ZIP streaming afterward does not bound the earlier table-query/CSV allocations.
- The independent db-manager source path uses a whole-table query and CSV parse at `db-manager/src/modules/backup.ts:95–110`; existing `db-manager/dist/modules/backup.js:99–111` corroborates that behavior.
- Weekly flow 02 uses the separate db-manager backup command path in `ops/src/weekly-flow-02/phases/02_createDatabaseBackup.ts` and `02_createDatabaseBackupCommand.ts`. That does not move portal-triggered backups outside the API.

The API compiled entry point, route, and helper have modification times around 2026-11-15 22:41:12 UTC, preceding the observed API activation. The db-manager helper is around 22:40:58 UTC that day. Filesystem dates are not exact build provenance or proof of in-memory module contents.

This corroborates Q3/Q4 against production's configured compiled artifacts. It is not an end-to-end portal request, a new crash reproduction, or proof that any future deployment is identical. No backup endpoint was called.

## Latest local database backup

The API and db-manager configured backup locations resolve to the same inspected directory. Its private path is omitted.

- Three ZIP archives were found.
- Newest by filesystem modification time: `db_backup_202612181300285.zip`.
- Modification time: 2026-12-18T13:02:11.222505Z.
- Filesystem size: 282,611,898 bytes, approximately 269.52 MiB.
- Age at collection: approximately 1.144 days.
- ZIP central directory opened successfully: 28 entries, including 27 CSV files; 920,419,444 total uncompressed entry bytes.

This is the newest existing readable archive, not a newly generated backup. Only metadata and the ZIP central directory were inspected. Member CRC verification, schema coverage, archive row counts, restore validity, and off-host recovery copies were not checked. Its size does not establish the API exporter's peak heap requirement.

## Recent errors

- Host-wide `journalctl -p err --since yesterday --no-pager -o json` returned no entries and no stderr warning.
- Window starts 2026-12-18 at local midnight and ends at collection around 2026-12-19 16:30 UTC.
- This is only the accessible error-priority journal, not a claim of error-free application behavior. Application file logs, lower-priority messages, database logs, and historical crash windows were not audited.
- No raw logs, credentials, address literals, or private configuration values are published.

## Evidence and review

- Commands included `date -u`, `hostname`, `git status`, `git branch --show-current`, `git rev-parse HEAD`, and the initial `git pull --ff-only origin main`.
- Host/runtime evidence: OS-release metadata, `uname -sr`, `/usr/bin/node --version`, npm and configured Python version, `free -b`, and reduced `df -h` capacity fields.
- Service evidence: `systemctl show`, service-unit content, service/timer lists, heap-related environment filtering, readable procfs command line, and cgroup memory controls.
- Probe: `env -u NODE_OPTIONS /usr/bin/node -e 'console.log(require("node:v8").getHeapStatistics().heap_size_limit)'`.
- Database: `pg_database_size(current_database())`, `pg_total_relation_size(relid)` ordered descending from `pg_stat_user_tables`, followed by safely quoted exact `count(*)` queries for the selected tables.
- Backup evidence: local filesystem metadata and Python zipfile central-directory inspection, without extraction or imports.
- Hermes collected primary evidence. Codex's independent static review was blocked by missing `codex-code-mode-host`; a subsequent no-tools Codex review used supplied evidence only. No independent Codex host inspection is claimed, and no shared tooling was repaired.

## Gaps and approval boundaries

1. Live API environment, exact running Node version, live V8 limit, and exact build revision remain unverified because of procfs permissions and lack of build provenance. No privileged access or instrumentation was added.
2. Dev and prod isolated default heap probes match, but runtime versions differ and data-volume parity is not established. Do not infer a reproduced crash or apply a heap override from this snapshot alone.
3. Heap alignment, production-backup handoff, dev restore/dry run, crash reproduction, exporter changes, and backup/restore validation remain pending. This research grants no approval for any of them.
4. Session Open Question 2 remains an operator decision. No backup was supplied for dev and no restore gate was checked by this task.
5. The existing weekly run and nonzero swap usage are observations, not instructions to interrupt work, tune memory, or perform database maintenance.

## December 21, 2026 addendum — successful production backup

### Scope and revision

- Nick reported pulling `dev_47_backup_heap_crash_fix`, rebuilding and restarting only the API, and requesting a backup through the admin database backup page.
- Read-only verification at 23:17:28–23:17:42 UTC confirmed the clean production checkout on that branch at `5e5b94e1a06a44f14d508a8b9e08ff14021c2dd7`. A checkout revision does not establish exact loaded-build provenance; new batch-export logs corroborated the tested behavior.
- This addendum and the linked report record the operator's completed deployment/test. Hermes did not initiate another backup, rebuild, restart, restore, or database modification.
- Publication for this task is explicitly on `dev_47_backup_heap_crash_fix`, overriding the snapshot workflow's default return-to-main step for this task only.

### Backup and API evidence

- December 21 UTC: API stopped orderly at 23:13:06, restarted at 23:13:11 under PID `1270403`, and was listening at 23:13:14. Pacific times were 15:13:06, 15:13:11, and 15:13:14 PST.
- Backup ran 23:13:45–23:15:39 UTC (15:13:45–15:15:39 PST); the API request returned HTTP 200 after approximately 113 seconds.
- Exporter summary: `1,895,266` rows, batch size `5,000`; total `113310` ms, export `66299` ms, ZIP creation `44908` ms.
- Existing archive `db_backup_202612212313459.zip`: `294,880,796` bytes, independently verified by filesystem metadata. This supersedes the December 19 newest-archive observation, not its historical record.
- Table-completion heap samples were `57–320 MB`; these are samples, not continuous maximum heap or peak RSS measurements. No further API crash was observed in the inspected post-restart journal through collection; the new API PID remained active.
- The earlier whole-table exporter description is a December 19 baseline, not the behavior observed during this successful batched backup. This single run does not certify every future workload or establish that unrelated API heap risks are resolved.
- The existing forwarded-header/trust-proxy rate-limit warning recurred but did not prevent backup success. Configuration was not changed.

### AI Approver continuity

- Worker-python remained active under PID `1873126`, continuously active since December 17 at 06:14:06 UTC; no worker restart was observed.
- At 23:17:41 UTC, AI Approver run `65`, job `0188`, was still running: `10,369 / 14,932` completed; failed, invalid-response, and skipped counters were all zero. These are historical counters, not a current progress update.
- Read-only PostgreSQL evidence found `2` run-65 prediction rows updated during the API stop-to-listening interval, `24` during backup, and `28` after backup through the query snapshot. Latest persisted update: 23:17:41.535 UTC.
- Persistence during both intervals supports worker independence for this event, beyond merely observing an active service. Mutable row timestamps are not an immutable execution history.
- No processing interruption or reported failure was observed. Zero slowdown or impact on every in-flight operation cannot be proved; no controlled throughput comparison or continuous host-resource sampling was performed.

### Remaining limits and source report

- Archive CRCs, manifest/CSV parity, restorability, and recovery copies were not checked. Archive creation and HTTP success do not prove recovery validity.
- This successful production test qualifies the earlier production-pending statements; it does not authorize future backups, restores, production changes, or crash reproduction.
- [Production backup and AI worker verification](../../docs/archive/202612/20261221_nn12prod_backup_success_ai_continuity_v01.md) contains the timeline, counts, limitations, and evidence provenance.
- Evidence: read-only service/journal inspection, summarized API file logs, ZIP metadata, worker run status, and PostgreSQL timestamp queries. No credentials, raw logs, address literals, or private configuration are included.
