---
created_at: 2026-12-14T18:42:58Z
updated_at: 2026-12-18T21:43:09Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12dev
---

# nn12dev server snapshot

Observed 2026-12-18, 21:41–21:43 UTC · Host `nws-nn12dev` · Environment `nn12dev`

The four NewsNexus12 runtime services were inactive when inspected. The API has no explicit heap-size override in the inspected startup configuration; an isolated default Node probe reported a 2,240 MiB V8 heap limit. Both the current source and existing compiled API backup helper still load whole tables into memory. Production parity and a safe crash reproduction remain unverified.

## Scope and revision

| Item | Observation |
| --- | --- |
| Service checkout | `/home/limited_user/applications/NewsNexus12` |
| Checkout before branch operations | `main`, `fcd6f112a80894a9297d016559e0c18e61f8b1c1` |
| Remote synchronization | Fetch succeeded; main matched origin/main; working tree clean |
| Research branch | `dev_45_voice_chat_dev_research`, created from that main revision |
| Configured service account | `limited_user` |
| Snapshot operator | `nick`, using Hermes |

- The checkout revision identifies files on disk, not the revision of compiled artifacts or a running process.
- Only snapshot and session Markdown are changed. No production host was accessed.
- No builds, installs, application imports, HTTP requests, jobs, backups, restores, database queries, service controls, or configuration changes were performed.
- A standalone Node process ran only the built-in V8 heap-statistics probe; it did not start the API.

## API heap configuration and host memory

| Item | Observation |
| --- | --- |
| OS / kernel | Ubuntu 24.04.5 LTS / Linux 6.8.0-155-generic |
| Configured API command | `/usr/bin/node dist/server.js` |
| Node version at configured executable | v24.24.0 |
| API start script in package.json | `node dist/server.js` |
| Explicit old-space override | None in the configured command or inspected unit environment |
| NODE_OPTIONS | Absent from the unit environment, its API environment file, and readable system-manager environment |
| API drop-ins | None reported by systemctl |
| Unit MemoryMax / MemoryHigh | Both infinity; ancestor cgroup limits were not established |
| Isolated default V8 heap limit | 2,348,810,240 bytes = 2,240 MiB |
| Total host RAM | 8,327,651,328 bytes, approximately 7.756 GiB |
| Available host RAM | 6,486,167,552 bytes, approximately 6.041 GiB |
| Total / used swap | 8,589,930,496 / 0 bytes, approximately 8 GiB total |
| npm / configured Python version | 11.21.3 / Python 3.12.3 |
| Root filesystem | 188G total; 59G used; 120G available; 33% used |

- No heap-override markers were found in `api/src/server.ts`, `api/dist/server.js`, or `api/src/config/env.ts`.
- The default probe cleared inherited NODE_OPTIONS and executed `/usr/bin/node` with `require('node:v8').getHeapStatistics().heap_size_limit`.
- V8's total heap limit is not the same quantity as an explicit `--max-old-space-size` setting, process RSS, or total host RAM.
- The API was stopped, with MainPID zero. There is no live API heap measurement here. Treat 2,240 MiB as this isolated default-process result, not a proven API-process ceiling under service execution.
- Host RAM and swap do not establish production parity, database volume, or a safe backup workload.

## Services and timers

| Unit | Active / substate | Enablement |
| --- | --- | --- |
| `newsnexus12-api.service` | inactive / dead | disabled |
| `newsnexus12-portal.service` | inactive / dead | disabled |
| `newsnexus12-worker-node.service` | inactive / dead | disabled |
| `newsnexus12-worker-python.service` | inactive / dead | disabled |
| `newsnexus12-db-manager.service` | inactive / dead | disabled |
| `newsnexus-weekly-flow-02.service` | inactive / dead | disabled |

- These observations supersede the December 14 active-service observations. No service was started to conduct this research, and the reason for the stopped state was not investigated.
- Runtime working directories remain the checkout's `api/`, `portal/`, `worker-node/`, and `worker-python/` folders. No current listening-port or HTTP health claim is made.
- `newsnexus-weekly-flow-02.timer` was not found; there is no observed live schedule.
- `newsnexus12-db-manager.timer` was loaded and enabled but inactive/dead. Its calendar expression is daily 23:00, with no next trigger reported.
- The live timer list contained ordinary OS maintenance timers, but no active NewsNexus application schedule. OS database-package housekeeping is not an application backup.

## Backup path and compiled evidence

Inspected checkout: `fcd6f112a80894a9297d016559e0c18e61f8b1c1`.

- Portal source `portal/src/app/(dashboard)/admin-database/backup/page.tsx:46` requests `/admin-db/create-database-backup` from the API.
- Source `api/src/routes/adminDb.ts:160–168` calls `createDatabaseBackupZipFile` from the API module, not the db-manager backup exporter.
- Existing compiled `api/dist/routes/adminDb.js:106–109` contains the same route and helper call. Its helper, `api/dist/modules/adminDb.js:83–89`, calls `findAll({ raw: true })`, parses all records into CSV, then writes that CSV.
- The source helper, `api/src/modules/adminDb.ts:57–64`, has the same whole-table export behavior. `db-manager/src/modules/backup.ts:95–111` independently loads each table and builds the entire CSV and buffer.
- Existing compiled `db-manager/dist/modules/backup.js` also contains the whole-table query and CSV parse pattern.
- Restore batching is separate: `db-manager/src/modules/zipImport.ts:36–38` defines a 1,000-row import batch and progress thresholds. That does not make either exporter batched.

The API compiled entry point and helper files have filesystem modification times around 2026-11-15 22:52 UTC; the db-manager helper is around 22:51 UTC that day. These dates are not build provenance. The on-disk compiled behavior corroborates the reported backup risk, but no running API or exact source-to-build commit correspondence could be verified.

## Latest local database backup

The configured db-manager backup directory was inspected without publishing its private configuration value. No archive was extracted or imported.

| Item | Observation |
| --- | --- |
| ZIP files found | 9 |
| Newest by filesystem modification time | `db_backup_202611092238021.zip` |
| Modification time, UTC | 2026-11-09T22:38:40.176810Z |
| Filesystem size | 93,629,534 bytes |
| Age at observation | Approximately 38.96 days |
| Entries | 28 total, including 27 CSV entries |
| Read-only ZIP integrity check | All members passed `zipfile.ZipFile.testzip()` CRC verification |

This is a structurally readable archive, not proof of complete current schema coverage, a successful restore, matching production-sized data, or an off-host recovery copy. The API backup directory was not separately audited.

## Recent errors

Window: `journalctl --since yesterday`, beginning December 17 at local midnight through collection around December 18 21:42 UTC.

- Host-wide error-priority query succeeded and returned one kernel entry without a NewsNexus text reference. Its cause was not investigated; raw text is omitted.
- All-priority queries returned 73 API, 25 portal, 10 node-worker, and 21 Python-worker entries. Each contained two systemd stopped messages.
- No entries in those four queries matched the bounded markers `error`, `fatal`, `traceback`, `out of memory`, or `heap`.
- These counts are not an exhaustive semantic log review. Application file logs, database logs, older crash windows, and production logs were not audited.

## Evidence commands

- `date -u`, `hostname`, `git status`, `git rev-parse HEAD`, branch and remote checks, and `git fetch origin`.
- OS-release metadata, `uname -sr`, runtime version commands, `free -b`, and `df -h` reduced to capacity fields.
- `systemctl show` for selected service properties, unit and manager environments reduced to heap-related findings, and `systemctl list-timers --all`.
- Read-only inspection of the named source/build files and API startup configuration, without loading application modules.
- Standalone default Node/V8 probe, local backup filesystem metadata, and ZIP CRC verification.
- Journal queries reduced to counts and classifications, without retaining private values or raw logs.

## Gaps and next decisions

1. Production heap configuration, RAM/swap, and data size require nn12prod evidence. No production connection was attempted.
2. Production comparison is required before recommending a precise dev heap setting. No setting was changed.
3. Restoring a production ZIP, reproducing the crash, and exercising a fixed exporter require separate approval and runtime availability. The session's restore gates remain unmet.
4. The stopped API prevents a live-process heap measurement and end-to-end portal backup verification. No restart was authorized or performed.
5. Whole-table export risk is corroborated in source and existing compiled files, but an exact compiled-build revision remains unknown.
6. The old local backup and inactive backup timer remain operational observations, not an instruction to repair or trigger either one.
