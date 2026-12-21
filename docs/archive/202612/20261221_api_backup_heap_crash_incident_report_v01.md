---
created_at: 2026-12-21T19:31:19Z
updated_at: 2026-12-21T19:34:03Z
created_by: codex (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# December 21, 2026 API crash incident report

## Abstract

The API encountered a fatal V8 JavaScript heap exhaustion error at 16:32:15 UTC. An unfinished database backup, started 31 seconds earlier, is the strongest candidate trigger. Source and compiled artifacts show unbounded whole-table reads and CSV construction. The exact failing allocation remains unknown.

After the reported operator restart, the API listened at 16:35:44 UTC. Independent AI prediction persistence continued during that interval. This report documents supplied read-only evidence; no remediation or reproduction was performed.

## Summary

- A retained journal entry explicitly identifies JavaScript heap exhaustion.
- Backup timing, incomplete artifacts, and the exporter’s memory behavior strongly implicate the API backup operation.
- The fatal-to-listening interval was 209 seconds, or 3 minutes 29 seconds.
- That interval is not a measured full user-visible outage or SLA duration.
- The failed backup directory remains; no matching ZIP was found.
- Independent AI processing remained active and persisted predictions during API unavailability.

## Scope and provenance

Hermes collected the supplied primary evidence read-only on `nws-nn12prod`, December 21, between 19:29 and 19:31 UTC, or 11:29–11:31 PST. This report analyzes that evidence rather than conducting an independent audit.

The repository initially had a clean `main` at `78b735d`. A fetch confirmed `HEAD` matched `origin/main`, with zero commits ahead or behind. The documentation branch `dev_46_api_crash_report` starts at that same base.

The current unit runs `/usr/bin/node dist/server.js` from `/home/limited_user/applications/NewsNexus12/api`, using `api/.env`. Its observed settings include:

- `Restart=no`; `RestartUSec=100ms`.
- `MemoryMax=infinity`; `MemoryHigh=infinity`.
- `LimitCORE=infinity`.

These are investigation-time observations, not conclusive evidence of identical settings at the crash. Environment-file contents are intentionally excluded.

## Timeline

All events occurred December 21, 2026. PST is UTC minus eight hours.

| UTC | PST | Evidence |
|---|---|---|
| 16:29:39 | 08:29:39 | Application log records ratings request start. |
| 16:29:58 | 08:29:58 | `POST /articles/with-ratings` returns 200: 19,602.110 ms, 18,642,309 response bytes. |
| 16:30:00–04 | 08:30:00–04 | Batch prediction requests return HTTP 200. |
| 16:30:46–47 | 08:30:46–47 | Backup-list and row-count requests return 200, taking 14.747 ms and 1,028.178 ms respectively. |
| 16:31:44 | 08:31:44 | Backup creation begins; proxy-related rate-limit warning appears. |
| 16:31:44–16:32:01 | 08:31:44–08:32:01 | Five observed CSV artifacts receive modification timestamps. |
| 16:32:14–15 | 08:32:14–15 | Final GC diagnostics precede fatal JavaScript heap exhaustion in PID 255033. |
| 16:34:24–25 | 08:34:24–25 | systemd records abort, core-dump result, and resource footer. |
| 16:35:28 | 08:35:28 | Service starts with PID 895782. |
| 16:35:34 | 08:35:34 | Logger and database startup resume; database target is `localhost:5432/newsnexus_prod`. |
| 16:35:44 | 08:35:44 | Server reports listening on `0.0.0.0:8001`. |
| 16:35:55 | 08:35:55 | Successful login returns 200; proxy warning also recurs. |
| 16:36:30 | 08:36:30 | Ratings request returns 200 with 24,924,373 response bytes. |

Sources: `newsnexus12-api.service` journal, 16:29:39–16:36:30 UTC; `/home/limited_user/logs/NewsNexus12API.log:16789–16824+`.

The operator reportedly restarted the service before investigation. The 129 seconds between the fatal message and systemd’s exit record do not independently establish time spent processing a core dump.

## Observed failure mechanism

The journal reports:

> FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory

At 16:32:15 UTC, GC diagnostics include:

- Scavenge: 1,722.6 → 1,714.3 MB, capacity 1,872.7 MB.
- Mark-compact: 2,620.7 → 2,574.7 MB, capacity 2,742.6 MB.

The native stack identifies no JavaScript table or allocation responsible for exhaustion.

systemd subsequently recorded `code=dumped`, `status=6/ABRT`, and result `core-dump`. Its footer reported 1.7G memory peak and 4.2M swap peak. Those figures must not be equated with V8 heap measurements or interpreted as evidence of kernel OOM termination.

One fatal error was found in the retained API journal scoped from December 21 at 00:00 UTC through investigation. No later fatal event appeared within that scope.

## Backup evidence and artifact trace

The application log provides this sequence:

- Lines 16789–16790: ratings start and response timing.
- Lines 16791–16820: database count/list activity.
- Line 16821: backup route entry at 16:31:44 UTC.
- Lines 16822–16823: empty suffix and backup directory.
- Lines 16824 onward: restart logging at 16:35:34 UTC.

The directory is `/home/limited_user/project_resources/NewsNexus12/db_backups/db_backup_202612211631449`. It remains present; no matching `db_backup_202612211631449.zip` was found.

| Observed CSV | Bytes | Modification time UTC |
|---|---:|---|
| `AiApproverPromptVersionV02.csv` | 4,817 | 16:31:44.928900 |
| `AiApproverRunV02.csv` | 14,768,743 | 16:31:45.764932 |
| `AiApproverArticlePredictionV02.csv` | 26,415,123 | 16:31:48.976056 |
| `Article.csv` | 187,718,208 | 16:32:00.475503 |
| `ArticleApproved.csv` | 20,199,805 | 16:32:01.283535 |

These five files were statted, not validated as restorable. No completion/error marker or completed backup HTTP entry appears before the fatal event. Treat the directory as an incomplete backup, not a valid recovery artifact. File order does not identify the failing table.

### Source and compiled implementation

- [`api/src/routes/adminDb.ts:160–184`](../api/src/routes/adminDb.ts#L160-L184): authenticated GET route, `databaseOperationLimiter`, and exporter call at line 168.
- `api/dist/routes/adminDb.js:106–109` (host-local compiled artifact): corresponding compiled route.
- [`api/src/modules/adminDb.ts:14–27`](../api/src/modules/adminDb.ts#L14-L27): registry enumerates exported models exposing `findAll` and `bulkCreate`.
- [`api/src/modules/adminDb.ts:30–64`](../api/src/modules/adminDb.ts#L30-L64): prepares directory, excludes configured models, reads each table without a limit at line 57, constructs whole CSV at line 61, and writes it at line 64.
- [`api/src/modules/adminDb.ts:74–85`](../api/src/modules/adminDb.ts#L74-L85): ZIP creation follows all table exports.
- `api/dist/modules/adminDb.js:49–89` (host-local compiled artifact): compiled registry and equivalent unbounded export; reads at line 83, parsing at 87, writing at 89.
- `api/dist/modules/adminDb.js:97–107` (host-local compiled artifact): subsequent ZIP creation.

Streaming the ZIP cannot bound earlier row and CSV materialization.

Observed compiled modification times were November 15, 22:41:12 UTC: `server.js` at `.344043`, `modules/adminDb.js` at `.391046`, and `routes/adminDb.js` at `.684060`. These timestamps do not establish deployment identity. The incident build SHA remains unknown.

## Candidate trigger, confidence, and unknowns

- High confidence: the process failed through V8 heap exhaustion.
- Strongest trigger candidate: backup export, supported by timing, incomplete artifacts, and matching unbounded implementation.
- Unproven: the exact table, allocation, and contribution of concurrent requests.
- Possible contributor: the earlier large ratings response may have added baseline pressure; its retained memory at the crash is unknown.

The `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` warning indicates a forwarded header with `trust proxy` false. Its recurrence before a successful post-restart login makes it insufficient evidence of the fatal mechanism. AI concurrency alone likewise does not establish causation.

## Impact and independent AI approver

The API stopped serving through the original process and resumed listening after restart. The requested backup did not produce an observed ZIP.

The independent `worker-python` service remained active, with `ExecMainStartTimestamp` December 17 at 06:14:06 UTC.

At 19:30:18.157597 UTC, AI65/job0188 reported 14,932 planned, 7,411 attempted/completed, zero failed, and zero invalid responses.

A bounded read-only database query at 19:30:56.068012 UTC found 7,419 retained run-65 prediction rows, latest at 19:30:55.525327 UTC. Different observation times explain the differing counts.

Of those rows, 45 had `updatedAt` within `[16:32:15, 16:35:44)` UTC, spanning 16:32:16.929822–16:35:42.041556. This supports continued persistence during API unavailability, not zero latency impact or completed AI processing.

## Comparison with existing notes

[`docs/20260810_NewsNexus12_database_backup_memory_fix.md`](../202608/20260810_NewsNexus12_database_backup_memory_fix.md) identifies whole-table/whole-CSV memory pressure in db-manager and recommends bounded batches, single headers, backpressure, stable ordering, snapshot consistency, and restore compatibility.

The inspected API source and compiled path remain unbounded. This evidence does not establish that a historical fix was merged.

[`docs/20261214_november_26_api_crash_incident_report_v01.md`](./20261214_november_26_api_crash_incident_report_v01.md) describes six overlapping article-summary requests as a different plausible trigger, with no backup start. A shared V8 signature does not establish a shared trigger. No full-history crash count is asserted here.

## Ranked recommendations — not implemented

1. Avoid repeating the production API backup until a safe path is authorized.
2. Bound export memory with batches and backpressure while preserving restore format. An isolated supervised worker also needs bounded memory.
3. Define cross-table snapshot consistency while AI writes continue; current sequential reads are not proven transactionally consistent.
4. Add sanitized table start/end logs, row counts, bytes, memory, PID, and build identity; bound concurrent expensive work.
5. Validate single and burst backups in staging with realistic tables and concurrent AI, including ZIP restoration, failure behavior, and cleanup.
6. Address exact trusted proxy hops separately. Consider supervised restart, backoff, health checks, and heap sizing as mitigations.

## Missing evidence and read-only verification

No dump was examined; `coredumpctl` was unavailable. The kernel journal query for 16:30–16:36 UTC returned no entries, which does not prove complete kernel coverage.

Example read-only checks:

```sh
journalctl --utc -u newsnexus12-api.service \
  --since '2026-12-21 16:29:00 UTC' \
  --until '2026-12-21 16:37:00 UTC' --no-pager

journalctl --utc -k \
  --since '2026-12-21 16:30:00 UTC' \
  --until '2026-12-21 16:36:00 UTC' --no-pager

systemctl show newsnexus12-api.service \
  -p ExecStart -p WorkingDirectory -p Restart -p RestartUSec \
  -p MemoryMax -p MemoryHigh -p LimitCORE

stat api/dist/server.js api/dist/modules/adminDb.js \
  api/dist/routes/adminDb.js

stat /home/limited_user/project_resources/NewsNexus12/db_backups/db_backup_202612211631449
test -e /home/limited_user/project_resources/NewsNexus12/db_backups/db_backup_202612211631449.zip
```

GET `/admin-db/create-database-backup` creates work and must not be probed as a health check.

## Scope verification and limitations

This documentation task performed no tests, build, reproduction, remediation, backup rerun, cleanup, service change, database mutation, or snapshot dump. No issue or PR was created.

Publication is restricted to this incident report; the final staged-file and remote-commit checks accompany publication. Exact allocation, incident build identity, complete outage duration, and backup restorability remain unverified.