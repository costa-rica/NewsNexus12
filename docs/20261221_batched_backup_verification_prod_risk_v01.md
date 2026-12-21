---
created_at: 2026-12-21T22:53:00Z
updated_at: 2026-12-21T22:53:00Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12dev
---

# Batched backup verification and production AI Approver risk

## Recommendation

The fix passed the previously failing development workload. An API-only deployment should not terminate an already-running worker-python AI Approver job. However, this is not a zero-impact guarantee: production units, deployed baseline, resource headroom, and live job persistence were not inspected for this report.

If the requirement is to avoid any disturbance, wait until AI Approver finishes. Otherwise, a carefully scoped production deployment and one monitored backup are reasonable only after the preflight below. Do not use an all-services deployment/restart command.

## Verified development result

Host: `nws-nn12dev`; branch: `dev_47_backup_heap_crash_fix`, inspected at `253933e`. The operator rebuilt and restarted the API before initiating the backup through the admin page.

| Check | Result |
|---|---|
| Runtime implementation | Compiled API delegates to `@newsnexus/db-manager`; package resolves to this checkout's `db-manager/dist/lib.js`. |
| Build/start order | API backup artifact modified 22:44:26 UTC; process started 22:44:39 UTC. |
| Backup request | December 21, 22:45:02–22:47:36 UTC; HTTP 200. |
| Duration/batch size | 154.535 seconds; 5,000 rows per batch. |
| ZIP | `db_backup_202612212245021.zip`, 303,503,099 bytes. |
| Exported data | 28 CSV tables; 3,419,923 rows. |
| Previously suspected table | `ArticleDuplicateAnalysis.csv`: 1,586,823 rows, 184,885,103 bytes. |
| Large content table | `ArticleContents02.csv`: 136,057 rows, 439,369,062 bytes. |
| Independent file checks | Every CSV parsed successfully; counts, SHA-256 hashes, sizes, and ZIP CRCs matched the manifest. ZIP members matched its declared CSVs plus `manifest.json`. |
| API after verification | Same PID `22358`, active, zero automatic restarts, root HTTP 200; no fatal/OOM/abort entries since startup. |

ZIP location: `/home/limited_user/project_resources/NewsNexus12/db_backups/`. Verification read the existing ZIP; it did not create another backup or restore a database.

Table-completion heap samples were below 300 MB, including 235 MB after duplicate analysis. These are sampled heap values, not continuous peak RSS measurements. The earlier dev crash exhausted approximately 2 GB of V8 heap. This successful run supports the batching fix for the tested dataset, not every possible production workload.

Full database restoration was not performed in this verification. CSV counts matched the snapshot manifest, not a new live-database count comparison.

## Why an API restart should not cancel AI Approver

- API and worker-python are separate systemd services/processes. On dev, neither declares `PartOf` or `BindsTo` coupling to the other; their `Requires` lists do not reference each other.
- Worker-python runs Uvicorn from its own virtual environment. API runs Node. Stopping only the API unit should not signal the worker's control group.
- The branch diff against `origin/main` contains no worker-python or db-models source changes. This does not establish equivalence to production's actual deployed commit.
- API startup calls `ensureSchemaReady`, which authenticates and checks required tables, rather than running a schema migration. Existing startup code may create missing configured admin users; startup is not universally write-free.
- The earlier production crash report records AI prediction persistence during API unavailability. This supports service independence, not proof that this exact deployment cannot affect the current job.
- API downtime temporarily interrupts portal polling/API access. A surrounding orchestrator that relies on API calls could experience failures even while an already-started worker job continues. This report did not verify the current production flow's orchestration/retry behavior.

## Residual risks while AI Approver runs

- Switching a shared checkout changes files underneath running services. Python can import modules lazily; do not assume every file is already loaded. Review the actual production-to-target diff, not just this branch versus main.
- Builds, PostgreSQL reads, temporary CSV writes, and ZIP compression compete for CPU, RAM, disk, and database connections. Batching bounds rows in application memory, not total host resource use or maximum individual-row size.
- Export uses one read-only `REPEATABLE READ` transaction across tables. Normal MVCC reads permit concurrent prediction writes, and the backup is a coherent snapshot rather than a write pause. Long snapshots retain old row versions and can increase vacuum/storage pressure; DDL lock interactions remain possible.
- Predictions committed after the snapshot begins will not appear in that backup. That is expected, not lost live processing.
- The API guard prevents simultaneous API backups only within that process; another CLI/weekly backup could still overlap. Avoid concurrent backup jobs.

## Production preflight and limited test boundary

1. Confirm production identity, clean Git state, current deployed commit, target commit, and the full diff. Stop if worker changes, incompatible schema changes, or unrelated deployment work are included.
2. Verify production systemd coupling and restart tooling. Record worker PID/start time, current AI job/run ID, attempted/completed/failed counters, and latest persisted prediction timestamp before any action.
3. Confirm CPU/RAM/disk/database headroom. Build only required Node packages in dependency order: db-models if needed, db-manager, then API. Review installed local-package links/dependencies; any installation must be scoped. Do not run blanket root build/install scripts without reviewing their effects.
4. Do not modify Python files, its virtual environment, worker environment, or job state. Do not restart worker-python, PostgreSQL, portal, worker-node, or the db-manager maintenance unit. Do not run migrations, restore commands, or database-mutating tests.
5. When explicitly authorized, refresh only the API through its allowed stop/start commands. Confirm API health, unchanged worker PID/start time, advancing job counters, and newly persisted predictions before triggering a backup.
6. Run one explicitly authorized backup while monitoring memory, disk, database latency, and AI progress. Validate the resulting ZIP/manifest. If AI persistence stalls or errors rise, stop further testing and investigate; avoid restarting the worker as a reflex.

Production deployment and test remain pending. This report authorizes no production action and makes no claim that the currently running production job has been independently checked.

## Evidence references

- Dev API journal and `/home/limited_user/logs/NewsNexus12API.log`, December 21, 22:44–22:51 UTC.
- `api/dist/modules/adminDb.js`, `db-manager/src/modules/backup.ts`, API/db-manager package scripts, `api/src/server.ts`, `api/src/modules/onStartUp.ts`, and `db-models/src/utils/ensureSchemaReady.ts`.
- Local `systemctl show` inspection of API/worker-python service dependencies and process boundaries.
- [Earlier production incident](20261221_api_backup_heap_crash_incident_report_v01.md) and [development crash comparison](20261221_nn12dev_backup_heap_crash_report_v01.md).

Only this documentation was changed for this task. No production connection, build, installation, restart, backup, database write, or remediation was performed.
