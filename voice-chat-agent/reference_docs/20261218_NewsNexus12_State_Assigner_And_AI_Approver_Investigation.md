---
created_at: 2026-12-18T18:16:58Z
updated_at: 2026-12-18T18:18:31Z
created_by: codex (gpt-6-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# NewsNexus12 state assigner and AI approver incident investigation

Prepared for Nick. This report covers 2026-12-11 00:00 UTC through the operational audit on 2026-12-18, approximately 18:10–18:17 UTC. Current database counts are an approximate 18:15 UTC snapshot. No fixes were performed.

## Finding

The concern is confirmed: state assignment and AI approval both ran, but neither completed its full intended work. The larger article cohort demonstrably exceeded the coordinator’s fixed 12-hour state assignment limit. Later state assignment and all three executed AI approval runs stopped after Codex usage-limit errors.

These were distinct interruptions. The weekly pipeline stopped at state assignment and never launched its scheduled AI approval phase. The later AI approval jobs were separate executions; they do not show that the weekly pipeline resumed.

The evidence does not establish an authentication failure, HTTP 429 response, model incompatibility, 14,000-item cap, or server resource overload. It also does not establish whether the provider’s usage capacity is now available.

## Weekly pipeline and state assignment

Weekly run 11 began on 2026-12-11 at 13:00:12.968 UTC. Its first RSS job, 0323, began at 13:02:19.864 and failed with `worker_restart` on December 12 at 07:00:54.503. Journald confirms a worker restart and stop timeout. This interrupted ingestion before state assignment began.

Continuation RSS job 0324 ran from December 12 at 07:05:53.796 through December 13 at 14:57:24.112, adding 9,879 articles. The earlier partial ingestion added 4,569. The durable run total was therefore 14,448 articles, which the pipeline log confirmed at 15:01:53. The 9,879 figure is the continuation’s addition, not the weekly total. [Pipeline log, lines 3478–3480](/home/limited_user/logs/newsnexus12-weekly-pipeline.log)

Run 11 recorded `firstRssArticleId` 514776 and high-water ID 514775. The combined original cohort comprised IDs 514776 through 529223. State job 0326 selected exactly 14,448 candidate IDs in that range. Its selection did not spill into older articles. [Node worker log, lines 107742–107755](/home/limited_user/logs/NewsNexus12WorkerNode1.log)

State job 0326 ran from December 13 at 15:51:57.106 to December 14 at 03:51:57.304: approximately 12 hours. It requested 14,448 articles with a 180-day age setting, using the `codex-cli` backend, model `gpt-6-luna`, and a 60-second iteration setting. [Node worker log, lines 122206–122210](/home/limited_user/logs/NewsNexus12WorkerNode1.log)

The job completed 9,950 articles, skipped none, and recorded no failed articles. It attempted 9,951; its final in-flight article, 519273, was canceled. Another 4,497 were never reached. In total, 4,498 selected articles were not completed. Historical completion was 68.9%.

The last successful article was 519274 at 03:51:54 UTC. Processing of 519273 began that same second. At 03:51:57.072, the coordinator recorded `monitoring_limit_reached`; at 03:51:57.103, it requested cancellation. The worker ended as `canceled_by_request`. This was coordinator cancellation, not evidence of a human canceling the job. [Rotated node log, lines 16144–16147](/home/limited_user/logs/NewsNexus12WorkerNode.log)

The deployed coordinator uses a 12-hour default, and the current ops environment sets `STATE_ASSIGNER_MONITORING_LIMIT_HOURS=12`. Its phase code records the monitoring-limit marker, requests worker cancellation, checks the terminal result, and raises `monitoring_limit`. The worker’s cancellation path returns accumulated counts. [Ops config, line 72](/home/limited_user/applications/NewsNexus12/ops/dist/config.js) [State phase, lines 133–201](/home/limited_user/applications/NewsNexus12/ops/dist/weekly-flow-02/phases/06_runStateAssignment.js) [State job, lines 175–215](/home/limited_user/applications/NewsNexus12/worker-node/dist/modules/jobs/stateAssignerJob.js)

The coordinator marked phase 6 failed at 03:56:57.261. Durable run 11 has `runCompleted=false`, `lastPhaseStarted=6`, `lastPhaseCompleted=5`, and no AI approver V02 job ID. Phase 7 did not launch. [Pipeline log, lines 3494–3500 and 3644–3646](/home/limited_user/logs/newsnexus12-weekly-pipeline.log) [Worker queues](/home/limited_user/project_resources/NewsNexus12/utilities/worker-node/queue-jobs.json)

At the observed average of 9,950 completions per 12 hours, completing 14,448 would have required approximately 17.4 hours, or another 5.4 hours. This linear estimate explains why volume mattered to the fixed deadline; it is not a completion guarantee. Quota, rate, and workload can change.

A separate state job, 0327, ran on December 17 from 19:43:48.641 to 20:58:47.500. It requested and selected 3,000 IDs from the original cohort, ranging from 516232 through 519273. It completed 863, failed three, and skipped none. Of its selection, 2,134 were never reached. [Rotated node log, lines 19173–19176 and 20907–20979](/home/limited_user/logs/NewsNexus12WorkerNode.log)

The last success was article 518399 at 20:58:31. Articles 518398, 518397, and 518396 then failed at 20:58:37, 20:58:42, and 20:58:47. Codex reported, “You’ve hit your usage limit ... try again at 9:24 PM.” The worker’s circuit breaker stopped after three failures since its last success.

Job 0327 ended queue-failed with counters of 863 completed, zero skipped, and three failed. Its error establishes a usage-limit interruption during this follow-up. It does not establish that the original 12-hour job failed from quota; that job’s recorded interruption was the coordinator deadline.

## AI approver executions

Three separate V02 AI approval jobs executed after the weekly pipeline stopped. All used `gpt-6-luna`, `article_position_count` selection, `allowPastApprovedBoundary=true`, and `descriptionFallback=false`. Their requested position counts and eligible article counts differ; the eligible counts overlap and must not be added together. [Python worker queue](/home/limited_user/project_resources/NewsNexus12/utilities/worker-python/queue-jobs.json)

- Run 62, queue job 0183, ran December 14 from 17:38:38.384706 to 18:51:30.917359 UTC. It requested 50,000 positions, planned 5,943 eligible articles, and attempted 1,026. It completed 1,023, failed three, and left 4,917 planned articles unattempted. It recorded no invalid or skipped results.

- Run 63, queue job 0184, ran December 14 from 20:42:50.840182 to 20:42:59.908621. It requested 100,000 positions and found 4,918 eligible articles. It attempted three, completed none, failed three, and left 4,915 unattempted. It recorded no invalid or skipped results.

- Run 64, queue job 0187, ran December 17 from 21:18:36.992454 to 21:18:51.733617. It requested 50,000 positions and found 5,248 eligible articles. It attempted three, completed none, failed three, and left 5,245 unattempted. It recorded no invalid or skipped results.

Each durable run ended with status `circuit_breaker` and ending reason `codex_cli_failures`. The Python worker logged “ERROR: You’ve hit your usage limit.” The December 14 errors included “try again at 9:37 PM.” Retry-clock messages have no specified CLI timezone, so the timeline above uses UTC log timestamps. [Python worker log, lines 2103–2366](/home/limited_user/logs/NewsNexus12PythonWorker.log)

Run 62’s failed articles were 527843, 527840, and 527838. Run 63 retried those same three while the limit still blocked work. Run 64 failed on 527836, 527829, and 527828. The executed Python orchestrator returns `circuit_breaker` after three consecutive failures rather than raising an exception. [Orchestrator, lines 14–17 and 74–123](/home/limited_user/applications/NewsNexus12/worker-python/src/modules/ai_approver_v02/orchestrator.py)

All three queue jobs nevertheless show `completed`, with null result and failure-reason fields. That queue status describes worker execution; it does not mean the AI approval work finished. No V02 run that started during the audited period fully completed. Run 61 was an expired, unaccepted preview with no start or attempts, so it is excluded from executed runs.

## Current records and remaining work

At the approximate December 18, 18:15 UTC snapshot, 14,432 of the original 14,448 article IDs remained in the fixed cohort range. Sixteen original IDs were no longer present. The original selection had no gaps. Historical state completions across jobs 0326 and 0327 total 10,813; 10,797 retained articles currently have a V02 state row.

That difference of 16 is consistent with the missing articles. The evidence does not individually establish why those articles are absent. Among retained state rows, 8,646 have a usable, non-null state, and 2,151 record a valid null-state decision without an error. None has an error row. A valid null-state decision is not a state-assignment failure.

Another 3,635 retained articles have no V02 state row. Reapplying normal state selection leaves 3,565 eligible candidates after its date, existing-state, and explicit-irrelevance filters. The larger 3,635 count is therefore not a safe batch instruction. Neither the original 14,448 nor the current missing-row count should be submitted blindly.

The current cohort has 1,021 completed AI prediction rows associated with run 62: nine `approved` and 1,012 `irrelevant`. Both are successful model outcomes. An advisory V02 prediction is not human approval. Run 62 historically counted 1,023 completions; the two-row difference from the current table remains unresolved.

Six current prediction rows are failed, across six unique articles. Three are run 63 rows with `attemptCount=2`; they were created on their first failure during run 62 and updated on retry. The other three are run 64 rows with `attemptCount=1`. Grouping today’s rows by run ID hides the first three run 62 failures.

The executed repository code updates a prediction row in place on retry, replacing its run ID and incrementing the attempt count. Its normal eligibility permits a prior failed or invalid prediction only at attempt count one. The three attempt-two failures are therefore exhausted under that policy, even though a provider usage limit caused the failures. [Repository, lines 109–200 and 587–717](/home/limited_user/applications/NewsNexus12/worker-python/src/modules/ai_approver_v02/repository.py)

A read-only reproduction of V02 eligibility for the retained fixed cohort found 5,239 never-attempted articles currently eligible, plus three failed articles eligible for one retry: 5,242 total. Three other failed articles need an explicit recovery decision. These are snapshot counts, not instructions to start a job.

Eligibility requires a usable latest V02 state, qualifying successful nonblank content unless description fallback is enabled, no human approval, and an eligible prediction history. Legitimate state, content, and human-approval exclusions mean approval is not expected for every original article. New ingestion can also displace articles from count-only position windows.

## Audit limits and recovery considerations

The investigation used durable queues, worker and pipeline logs, deployed job and coordinator code, read-only PostgreSQL queries, and reduced run API responses.

Database evidence came from `WeeklyArticleFlowRuns02` rows 11–12, `AiApproverRunsV02` rows 61–64, `Articles`, both state-contract tables, `AiApproverArticlePredictionsV02`, content, approval, and relevance tables. Queries ran inside `BEGIN READ ONLY`, with session-level read-only protection and a 45-second statement timeout.

The cohort was bounded by article IDs 514776–529223. Counts use distinct article IDs where appropriate; V02 eligibility was reproduced from the executed repository query without creating a preview or starting a job. Database retry rows and retained article counts can change, so current rows cannot replace historical run counters. Direct Python worker logs supplied approval errors that journald’s mostly HTTP access entries did not show.

At 18:17 UTC, both worker services were active. Worker-node `/health` returned HTTP 200, and worker-python `/` and the V02 run-read endpoint returned HTTP 200. Its generic `/health` URL returned 404 because that route is not defined, not because the worker was down.

Only RSS job 0328 was running in the node queue; the Python queue had no queued or running jobs. These checks establish responsiveness, not restored model quota.

Workers were active when audited. New weekly run 12 began December 18 at 13:00:19.757 and was still in phase 4 RSS at the 18:12 database snapshot, with job 0328 running, phase 3 last completed, and no recorded error. It had no state or AI job yet. This is a new week’s ingestion, not run 11 recovery.

A warning about a missing code-mode host or bubblewrap appears, but thousands of successful prompt-only calls preceded the usage-limit errors. It is not demonstrated as the application’s bulk failure cause. The diagnostic Codex filesystem runner itself failed because `/usr/local/bin/codex-code-mode-host` was missing. Codex authored this report from primary evidence collected by Hermes; Hermes verified it against that evidence. This is not an independent Codex host audit.

The operational investigation was read-only. It made no application, code, environment, or database changes; restarted no workers; submitted no jobs; copied no credentials; and ran no provider canary. The observed counts may have changed with ongoing ingestion.

For an authorized recovery:

1. Verify the actual worker service user’s quota and account capacity, and plan within permitted provider capacity. Avoid repeated bulk retries while usage is exhausted. A model canary requires explicit authorization.
2. Review the 12-hour cap against the observed 17.4-hour sizing estimate, or use bounded, resumable work with exact cohort selection. More time alone cannot resolve a quota limit.
3. Continue incomplete state assignment under documented continuation semantics, retaining run 11’s failed history. Refresh eligibility before approving eligible articles from the fixed cohort. Do not rerun the whole pipeline blindly.
4. Expose durable AI run status, counts, and ending reason wherever queue completion is shown. Audit alert publication separately; it was outside this investigation.
5. Decide an explicit recovery policy for the three quota-failed articles whose normal retry eligibility is exhausted. No manual database edits were authorized.
6. Reconcile selected, attempted, completed, and failed counts with persisted outputs after recovery, keeping legitimate exclusions separate from failures.