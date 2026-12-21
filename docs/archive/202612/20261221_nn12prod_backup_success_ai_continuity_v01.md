---
created_at: 2026-12-21T23:20:50Z
updated_at: 2026-12-21T23:21:56Z
created_by: codex (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# Production Backup and AI Worker Verification

## Summary

One operator-requested production backup completed successfully on December 21, 2026, after the reported deployment of the batched exporter fix. Database observations showed AI prediction persistence during both the API restart and backup.

Hermes collected the evidence through read-only checks. Codex drafted this report from supplied evidence and did not independently inspect production. Findings apply to this backup and the collection window; they do not establish a global repair guarantee.

## Deployment and Timeline

Nick reported pulling `dev_47_backup_heap_crash_fix`, rebuilding the API, restarting it, and requesting a backup through the `admin-database/backup` portal.

Hermes checked production from 23:17:28–23:17:42 UTC. The checkout was clean on `dev_47_backup_heap_crash_fix` at `5e5b94e1a06a44f14d508a8b9e08ff14021c2dd7`, tracking the same remote revision.

That revision alone does not prove the exact loaded build. Successful batch-export logs corroborate changed exporter behavior.

All times below are December 21, 2026. Pacific time was PST, UTC−8.

| Event | UTC | Pacific |
| --- | --- | --- |
| Old API PID 895782 stopped orderly | 23:13:06 | 15:13:06 |
| New API PID 1270403 started | 23:13:11 | 15:13:11 |
| API listening | 23:13:14 | 15:13:14 |
| Backup started | 23:13:45 | 15:13:45 |
| Backup completed | 23:15:39 | 15:15:39 |
| Worker snapshot | 23:17:41 | 15:17:41 |

## Backup Artifact and Result

`GET /admin-db/create-database-backup` returned HTTP 200 in 113318.785 milliseconds. The exporter summary recorded:

- Total: 113310 ms; export: 66299 ms; ZIP creation: 44908 ms.
- Rows exported: 1,895,266; batch size: 5,000.
- ZIP bytes: 294,880,796.

The existing artifact, `db_backup_202612212313459.zip`, independently measured 294,880,796 bytes. The matching size supports artifact creation; archive contents were not read or validated. No CRC validation, manifest validation, or restore testing was performed.

Table-completion heap samples ranged from 57–320 MB. These samples do not represent peak RSS or a continuously measured heap maximum.

Through evidence collection, the API remained active under PID 1270403 with `NRestarts=0`. No further API crash was observed in the post-restart journal.

An existing `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` warning appeared at backup start. It was nonfatal for this request; the proxy/rate-limit configuration warning remained unresolved.

## Worker Continuity

`worker-python` was active under PID 1873126, unchanged from earlier inspections, with `NRestarts=0` and a start time of December 17 at 06:14:06 UTC.

At 23:17:41 UTC, run 65/job 0188 was running: 10,369 completed of 14,932 planned, with zero failed, invalid, or skipped.

A standalone PostgreSQL client used existing environment credentials without printing them. Startup settings enforced `default_transaction_read_only=on` and a 5,000 ms statement timeout. Queries were limited to run 65 prediction timestamps.

Observed rows included:

- 2 updated during `[23:13:06, 23:13:14)` UTC.
- 24 updated during `[23:13:45, 23:15:39]` UTC.
- 28 updated after completion through the query snapshot.
- Latest update: 23:17:41.535 UTC.

These observations demonstrate actual persistence during the API restart and backup. Timestamp rows are mutable records, not immutable event logs; counts describe observation-time evidence.

## Limits and Publication Scope

No interruption or reported failure was observed. Evidence cannot prove zero slowdown, unaffected handling of every inflight request, or safety of every future backup. No controlled throughput comparison or continuous host-wide sampling occurred.

Hermes verification and documentation created no additional backup, rebuild, restart, database mutation, or restore.

Publication scope is only this report and a dated snapshot addendum on `dev_47_backup_heap_crash_fix`, not `main`. Only these two documentation files are included in the publication scope; no runtime files are changed.

## References

- [Historical development verification and risk](20261221_batched_backup_verification_prod_risk_v01.md): production-pending language is now qualified by this limited production test.
- [Earlier production OOM incident](20261221_api_backup_heap_crash_incident_report_v01.md).
- [Production snapshot](../voice-chat-agent/server_snapshots/nn12prod.md): dated addendum records the same verification; the December 19 whole-table description no longer describes the tested exporter.

Evidence sources: `systemctl show`, API journald, `NewsNexus12API.log`, existing ZIP stat, worker `GET /ai-approver-v02/runs/latest`, and read-only PostgreSQL observations.