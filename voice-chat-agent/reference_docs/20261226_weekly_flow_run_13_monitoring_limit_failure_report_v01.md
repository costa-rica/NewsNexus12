---
created_at: 2026-12-26T23:58:00Z
updated_at: 2026-12-26T23:59:11Z
created_by: codex (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# Weekly Flow Run 13: Monitoring Deadline Rejected a Completed State Assignment Job

## Executive summary

- Weekly flow run `13` stopped in Phase 6 on `2026-12-26` at approximately `23:18:11 UTC`.
- Worker job `0334` had already reported successful completion at `23:13:49 UTC`, with `9411` completed, `0` skipped, and `0` failed.
- The coordinator reached its monitoring deadline using a previously observed running status. It persisted a monitoring-limit marker before refreshing worker status.
- Cancellation returned `404 NOT_FOUND`. Subsequent verification observed `completed`, but the coordinator still raised `monitoring_limit` and exited with status `1`.
- The durable run remains incomplete, with Phase 5 the last completed phase. Phase 7 was not started.

The evidence supports a coordinator deadline-handling defect. Worker-reported completion does not independently establish correctness of every database state assignment.

No recovery was performed. This report proposes changes and verification; it does not authorize application changes, tests, builds, restarts, or recovery.

## Authorship and evidence provenance

Codex authored this analysis from primary evidence supplied by Hermes. Hermes collected the live evidence on `2026-12-26` between `23:51` and `23:56 UTC`.

Codex did not independently inspect the host, database, repository, journals, or runtime. No tools were called while preparing this report.

Hermes identified:

- Host: `nws-nn12prod`.
- Production repository: `/home/limited_user/applications/NewsNexus12`.
- Production branch: `main`.
- Production HEAD: `0bc5a5d48a879919bd0511361a51217bc91ba75e`.
- Remote `main`: `4b67ff4`, seven commits ahead, including portal and lockfile changes.

Hermes reported that preparation used an isolated detached worktree based on `origin/main`, leaving the production checkout unchanged.

## UTC timeline

All timestamps below are UTC. Milliseconds are retained only where supplied by durable records. Journal events have second-level precision.

| Timestamp | Evidence | Event |
| --- | --- | --- |
| 2026-12-25 13:00:11 | systemd | Service execution started. |
| 2026-12-25 13:00:12.652 | Durable run | Run `13` started. |
| 2026-12-25 13:00:17.950 | Durable run | Phase 1 completed; `1653316` duplicate rows deleted. |
| 2026-12-25 13:02:10.434 | Durable run | Phase 2 backup completed; `byteSize=295141359`, `manifestVersion=1`. Archive validity was not restore-tested. |
| 2026-12-25 13:02:18.018 | Durable run | Phase 3 completed; `2964` rows deleted using cutoff `2026-06-28` and threshold `180` days. |
| 2026-12-25 13:02:18.023 | Durable run | Phase 4 started. |
| 2026-12-26 10:43:08.795 | Durable run | Phase 4 completed; job `0332` exhausted all queries successfully. `rssArticlesAddedCount` and `articleCount` were `9411`. |
| 2026-12-26 10:43:09.098 | Job evidence | Phase 5 semantic job `0333` started. |
| 2026-12-26 11:15:39.253 | Job evidence | Job `0333` ended. |
| 2026-12-26 11:18:11.209 | Durable run | Coordinator recorded Phase 5 completion. |
| 2026-12-26 11:18:11.215 | Durable run | Phase 6 started with input count `9411` and threshold `180`. |
| 2026-12-26 11:18:11.265 | Job evidence | State assignment job `0334` created. |
| 2026-12-26 11:18:11.470 | Job evidence | Job `0334` started. |
| 2026-12-26 23:13:35 | Worker journal | Status request returned `200` in `131 ms`; worker was still processing item `9409/9411`. |
| 2026-12-26 23:13:49 | Worker journal | Article `544206` processed successfully. Worker reported `9411` completed, `0` skipped, `0` failed, followed by queue completion for job `0334`. |
| 2026-12-26 23:18:11.298 | Durable marker | Monitoring limit recorded as reached. |
| 2026-12-26 23:18:11.320 | Durable marker | `cancellationRequestedAt` recorded; cancellation outcome `not_found`. |
| 2026-12-26 23:18:11 | Worker journal | Cancellation request returned `404 NOT_FOUND` in `5 ms`; subsequent status request returned `200` in `50 ms`. |
| 2026-12-26 23:18:11.375 | Durable marker | Verification recorded `kind=inactive`, `status=completed`. |
| 2026-12-26 23:18:11.379 | Durable run | Phase 6 failure recorded with category `monitoring_limit`. |
| 2026-12-26 23:18:11 | Coordinator journal / systemd | Coordinator raised `RunStateAssignmentError`; service exited `1`, with `Result=exit-code` and `ActiveState=failed`. |
| 2026-12-26 23:51–23:56 | Hermes collection | Live evidence collected; no recovery performed. |

The worker completion event precedes coordinator failure by approximately four minutes and twenty-two seconds. No exact millisecond `endedAt` for job `0334` is established by the supplied journal.

## Impact

- Run `13` remains `runCompleted=false`, with `runCompletedAt=null`.
- `lastPhaseStarted=6`; `lastPhaseCompleted=5`.
- Phase 6 worker completion was not accepted as coordinator completion.
- `aiApproverV02JobId` is null, and Phase 7 is absent from the inspected run record.
- Downstream approval work for this run did not begin through the recorded weekly flow.

The supplied evidence does not show cancellation interrupting the worker. The worker had already reported completion before cancellation was attempted.

There is no independent per-item database audit establishing that all `9411` intended state assignments were correct, complete, or durable. No wider customer-facing impact or data-loss conclusion is established.

## Durable evidence versus worker evidence

| Evidence layer | Observed finding | What it establishes |
| --- | --- | --- |
| `WeeklyArticleFlowRuns02`, run `13` | Incomplete run; Phase 6 failure; Phase 5 last completed | Durable coordinator outcome |
| Phase 6 monitoring marker | Cancellation `not_found`; verification `inactive/completed`; latest progress `monitoring_limit_not_found` | Coordinator recorded terminal worker completion but retained the monitoring-limit failure |
| Worker journal | Job `0334` completed; counters `9411/0/0` | Worker-reported processing success |
| Earlier Articles count | `9411` durable Articles with `id > 544205` | Corroboration of ingested output count, not state assignment correctness |
| systemd and coordinator journal | Exception and exit status `1` | Coordinator process failure |

The durable marker and worker journal agree that the worker reached terminal completion. The disagreement concerns whether that completion could satisfy Phase 6 after the coordinator applied the monitoring-limit marker.

## Diagnosis and file references

### Deadline handling uses a stale active observation

In `ops/src/weekly-flow-02/phases/06_runStateAssignment.ts:802–825`, the coordinator stores the observed active job, computes remaining monitoring time, and sleeps for the smaller of the polling interval and remaining time.

After sleeping, lines `816–824` invoke `cancelMonitoringLimitedJob` immediately when the deadline has elapsed. This branch does not refresh status before acting on the previously observed job.

The deployed compiled branch has the same ordering in `ops/dist/weekly-flow-02/phases/06_runStateAssignment.js:512–520`.

The supplied sequence fits this path:

1. The coordinator observed running work before completion.
2. The worker completed during the final polling interval.
3. The capped sleep reached the twelve-hour invocation deadline.
4. The coordinator entered monitoring-limit handling before obtaining fresh status.

This is a strongly supported causal interpretation of the records and inspected code, rather than an independently captured execution trace of every polling-loop step.

### The marker disqualifies completion before verification

In `ops/src/weekly-flow-02/phases/06_runStateAssignment.ts:299–308`, the cancellation helper first persists the monitoring-limit marker.

It then attempts cancellation at line `319`. Lines `345–353` obtain and persist verification when cancellation did not return `canceled`.

Despite verification observing `completed`, lines `369–372` unconditionally throw:

> State assignment reached its monitoring limit; the marked job result was not trusted

The durable record matches this behavior: `not_found` cancellation, completed verification, then `monitoring_limit` failure.

### Both execution and persistence enforce the marker

In `ops/src/weekly-flow-02/phases/06_runStateAssignment.ts:687–706`, a completed monitoring-limited job cannot complete Phase 6 in the current invocation. On continuation, that terminal job may instead become eligible for replacement.

In `ops/src/weekly-flow-02/sequelizePersistence.ts:1084–1095`, persistence independently rejects Phase 6 completion when the monitoring marker matches the job ID and creation timestamp.

A simple resume therefore cannot be assumed to adopt job `0334` successfully. It may create replacement work. Manually changing completion flags would bypass the intended validation path.

### Completion validation must remain intact

The normal success path requires a validated result at `ops/src/weekly-flow-02/phases/06_runStateAssignment.ts:708–760`. It rejects a selected workload with zero completed articles.

Persistence checks saved job identity at `ops/src/weekly-flow-02/sequelizePersistence.ts:1079–1083`, then validates counters and the requested-count bound at lines `1104–1113`.

A fix must preserve protections for actual failures, malformed results, mismatched identity or inputs, and genuinely active jobs at timeout.

### Runtime and continuation context

Hermes confirmed the launch chain:

`npm` → `ops/scripts/runWeeklyFlow02.sh` → `ops/dist/weekly-flow-02/index.js`

The coordinator stack points to:

- `ops/dist/weekly-flow-02/phases/06_runStateAssignment.js:201`.
- `coordinator.js:364`.
- `entrypoint.js:35`.

Hermes found no differences under `ops`, `worker-node`, or `db-models` between production HEAD and remote `main`. Exact loaded-code provenance was not independently fingerprinted.

`ops/src/weekly-flow-02/runSelection.ts:37–79` allows automatic continuation of eligible incomplete runs within seventy-two hours of run start. Explicit continuation follows separate checks at lines `51–64`.

Run selection eligibility does not establish safe handling of the marked Phase 6 job.

## Uncertainty and evidence limits

- Codex analyzed Hermes-supplied evidence without independent access.
- The inspected database evidence covers the coordinator row and an earlier Articles count, not individual state assignment rows.
- Worker counters and success logs do not prove per-item business correctness.
- Job `0334` has a journal completion event at `23:13:49 UTC`; an exact millisecond `endedAt` was not supplied.
- Terminal verification was recorded, but the full validated result payload at that moment was not reproduced in the evidence.
- The inspected source and compiled branch support the diagnosis; exact in-memory loaded artifacts were not fingerprinted.
- The backup has recorded metadata but was not restore-tested.
- No recovery behavior was exercised.

## Proposed remediation

These are engineering proposals requiring separate authorization.

1. Refresh and validate worker status at the monitoring boundary before persisting a disqualifying marker or requesting cancellation.
2. Route an eligible completed result through the existing identity, input, result, and business validation path.
3. Retain timeout and cancellation handling when the fresh observation shows the job remains active.
4. Define the race policy for completion between the boundary refresh and cancellation. Preserve evidence of whether cancellation became effective.
5. Review marker persistence and continuation together. Specify whether previously marked terminal jobs require replacement or can undergo an explicitly authorized reconciliation.
6. Distinguish deadline observation, cancellation outcome, terminal verification, and accepted business completion in diagnostics.

Increasing the timeout alone would move the boundary without correcting the stale-status ordering defect.

## Proposed regression tests

Tests should use a fake clock and controlled worker responses. No tests were run for this report.

| Scenario | Required assertion |
| --- | --- |
| Job completes during the final polling interval | Boundary handling refreshes status and accepts a valid completion before applying a disqualifying marker. |
| Completed status at the deadline with full counters | Valid identity, inputs, and result permit Phase 6 completion through normal persistence. |
| Job remains active at the deadline | Monitoring-limit policy and cancellation remain enforced. |
| Completion arrives after effective cancellation | Completion cannot silently override cancellation policy or advance Phase 7. |
| Cancellation returns `not_found` and verification reports completed | Explicit race policy governs the outcome; verification is not discarded by an unconditional failure. |
| Continuation encounters a marked terminal identity | Reviewed replacement or reconciliation behavior is deterministic and preserves job identity checks. |
| Malformed result, mismatched identity/input, failed job, or invalid counters | Existing rejection protections remain effective. |
| Worker reports completed without accepted business validation | Phase 7 remains blocked. |

## Safe operator-authorized recovery prerequisites

No recovery is authorized by this report. Before any recovery action:

1. Obtain explicit operator authorization for the precise recovery procedure and scope.
2. Preserve the run row, monitoring marker, relevant journals, job identity, and available result payload.
3. Reconfirm current coordinator and worker activity, including whether another invocation or replacement job exists.
4. Verify job `0334` against its creation timestamp, saved inputs, validated result, and required per-item database outcomes.
5. Review replacement behavior, idempotency, and duplicate-processing risk for marked terminal jobs.
6. Review continuation selection using the actual recovery time; do not assume automatic selection still chooses run `13`.
7. Establish an approved rollback or reconciliation plan and verify required backup usability.
8. Define observable acceptance criteria for Phase 6 and Phase 7 before execution.

Do not blindly resume the flow, manually clear the monitoring marker, or set completion flags based solely on worker counters.

## Read-only verification queries and commands

Codex did not execute these checks. Hermes subsequently executed both SQL examples through a bounded read-only production connection and verified that each returned one row. Shell commands below are reproduction references for the read-only evidence review.

Run the SQL through an approved read-only PostgreSQL connection to the existing production database. The examples use quoted mixed-case identifiers and a bounded read-only transaction.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';
SELECT
  id,
  "runStartedAt",
  "runCompleted",
  "runCompletedAt",
  "lastPhaseStarted",
  "lastPhaseCompleted",
  "stateAssignerJobId",
  "aiApproverV02JobId",
  "phaseData"
FROM "WeeklyArticleFlowRuns02"
WHERE id = 13;
COMMIT;
```

The following count corroborates only the previously reported Articles count. It does not identify the exact state-assignment target set or validate its state rows.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';
SELECT COUNT(*) AS articles_above_reported_id_boundary
FROM "Articles"
WHERE id > 544205;
COMMIT;
```

Read the incident-window journals with UTC formatting. The first command retains available timestamp precision; it cannot manufacture milliseconds absent from the journal records.

```sh
journalctl -u newsnexus12-worker-node.service -u newsnexus-weekly-flow-02.service \
  --utc --no-pager -o short-iso-precise \
  --since '2026-12-26 23:10:00 UTC' \
  --until '2026-12-26 23:20:00 UTC'
```

For a focused view, retain the unfiltered output separately before filtering:

```sh
journalctl -u newsnexus12-worker-node.service -u newsnexus-weekly-flow-02.service \
  --utc --no-pager -o short-iso-precise \
  --since '2026-12-26 23:10:00 UTC' \
  --until '2026-12-26 23:20:00 UTC' |
  rg '0334|544206|9411|monitoring_limit|RunStateAssignmentError|State assigner finished|Queue job completed'
```

Inspect the relevant source and deployed compiled branches without modifying files:

```sh
sed -n '290,373p;687,827p' \
  /home/limited_user/applications/NewsNexus12/ops/src/weekly-flow-02/phases/06_runStateAssignment.ts

sed -n '509,524p' \
  /home/limited_user/applications/NewsNexus12/ops/dist/weekly-flow-02/phases/06_runStateAssignment.js

sed -n '1074,1115p' \
  /home/limited_user/applications/NewsNexus12/ops/src/weekly-flow-02/sequelizePersistence.ts

sed -n '1,80p' \
  /home/limited_user/applications/NewsNexus12/ops/src/weekly-flow-02/runSelection.ts
```

Per-item verification requires the actual schema, saved target membership, and business validation rules. No speculative state-table query is supplied.

## Publication scope

Only these report copies are authorized for commit and push to remote `main`:

- `docs/20261226_weekly_flow_run_13_monitoring_limit_failure_report_v01.md`
- `voice-chat-agent/reference_docs/20261226_weekly_flow_run_13_monitoring_limit_failure_report_v01.md`

Publication must preserve the additional commits already on remote `main` and leave the production checkout unchanged.

This publication is documentation-only. No application code or configuration was changed, and no application tests, builds, restarts, or recovery were performed. Codex authored from supplied evidence; the CLI saved its final response. Hermes reviewed and corrected metadata and PostgreSQL verification examples before publication.