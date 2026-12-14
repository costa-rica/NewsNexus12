---
created_at: 2026-12-14T16:55:57Z
updated_at: 2026-12-14T16:58:56Z
created_by: codex (gpt-6.2-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# NewsNexus12 API crash on November 26, 2026

## Abstract

The production API stopped at 13:56:26 UTC when Node.js exhausted its JavaScript heap. Six article-summary requests started in the preceding 42 seconds, and the journal records no completions for them before the crash.

The inspected code loads large sets of database records into memory for each summary, so overlapping requests are a plausible trigger. The initiating client and exact allocation remain unknown. The first preventive change is to count articles in the database and bound concurrent summary work.

## Scope and evidence

Codex’s initial inspection attempt failed because the code-mode helper was missing. The analysis relies on journal, application log, source, compiled JavaScript, and command output excerpts supplied by Hermes. Codex completed no independent inspection or testing and made no implementation or operational changes.

The supplied evidence establishes process failure. Recovery time and user impact beyond the observed requests are unknown.

## Timeline in UTC

| Time | Observation |
| --- | --- |
| 13:53:46 | `POST /articles/with-ratings` returned 200 in 17,700 ms. Morgan logged 38,135,297 response bytes. |
| 13:53:49–50 | `GET /articles/approved` logged 278,524 articles before filtering and 11,509 after. It returned 200 in 7,374 ms, with 32,256,009 logged response bytes. |
| 13:54:26–52 | An earlier `POST /articles/table-approved-by-request` started and returned 200 in 26,876 ms. Its response was 1,549,068 bytes. |
| 13:55:31–32 | The table’s Excel export started and returned 200. |
| 13:55:44–46 | Four new table-summary POSTs started at :44 and two at :46. No journal completion entries for those six appear before the fatal error. |
| 13:56:25–27 | V8 mark-compaction left about 2,047 MiB in use. Node PID 23286 reported fatal JavaScript heap out of memory at :26. At :27 systemd recorded `6/ABRT` and `core-dump`. |

Sources are the supplied service journal and `NewsNexus12API.log:11179–11198`. The application log timestamps align with the UTC journal in this window. Application entries mark handler starts, while the journal’s Morgan lines record request outcomes (`api/src/app.ts:32`).

## Failure mechanism and candidate trigger

The fatal V8 message and `SIGABRT` establish JavaScript heap exhaustion. The evidence does not establish a kernel OOM kill or a memory leak. The GC figure describes V8 heap usage. The systemd footer separately reports a 119.7M memory peak, whose accounting cannot be reconciled from the excerpts.

The final summary burst is the strongest candidate for immediate allocation pressure. The earlier summary took nearly 27 seconds, and six more began within two seconds. Concurrent calls can hold independent query results and derived arrays.

The large earlier responses show substantial work, but their retained memory at crash time is unknown.

- Summary route. Each call awaits the request metadata helper, then the approval helper, before counting, copying, filtering, sorting, and serializing results. There is no evidence that each of the six calls reached the second helper. `api/src/routes/articles.ts:1097–1156`, `api/dist/routes/articles.js:776–819`.
- Summary helpers. The first unbounded `findAll` hydrates request records and associations before formatting them. The second hydrates full article and approval ORM records without a row limit. Its optional lower bound applies to `Article.createdAt`. A required approval association establishes presence without testing `isApproved`. `api/src/modules/articles.ts:119–207`, `api/dist/modules/articles.js:52–126`.
- Approved list. Broad SQL left joins fetch states, approvals, and report contracts, including `textForPdfReport`. There is no SQL filter or row limit before results are assembled in memory. The route then filters by `isApproved === true` or `1` and serializes the list. `api/src/modules/queriesSql.ts:458–505`, `api/src/routes/articles.ts:259–313`, `api/dist/modules/queriesSql.js:356–400`, `api/dist/routes/articles.js:176–204`.
- Ratings list. Server cursor pagination and a clamped limit already exist, and the compiled route uses a map keyed by article ID for AI scores. `api/src/routes/articles.ts:885–944`, `api/dist/routes/articles.js:636–686`.

  Hermes verified that the current code sets `WITH_RATINGS_DEFAULT_LIMIT = 20000` and `WITH_RATINGS_MAX_LIMIT = 40000`, matching the article-list default and maximum. The requested and effective page sizes for the incident request are unknown. `api/src/modules/pagination.ts:1–4`, `api/dist/modules/pagination.js:5–12`.

No backup start appears for November 26 in the supplied evidence. The supplied backup-failure correlations are limited to October 8 and November 18, with start markers at `NewsNexus12API1.log:54817` and `NewsNexus12API.log:9588`, respectively.

The deployed compiled API excerpts corroborate the inspected source behavior. Git history includes relevant commits that predate the incident, including `94edf09` for ratings pagination. The exact API and portal revisions served on November 26 remain unknown.

## How the portal can initiate duplicate requests

A date change dispatches new Redux parameters and directly starts a fetch. The fetch callback depends on the entire parameters object. When that object changes, the effect can invoke the callback again. The Refresh button can start another fetch while loading. `portal/src/app/(dashboard)/analysis/article-requests/page.tsx:21–68, 139–167`.

The shown path has no same-filter deduplication or cancellation. It can initiate overlapping requests, but the evidence does not attribute the six starts to this page, a single client or session, or any specific date filter.

## Ranked preventive changes

1. Replace summary hydration with SQL counts. Count each qualifying article once, even with multiple approval rows. Preserve the optional inclusive `Article.createdAt` cutoff, association-presence rule, per-request counts, manual bucket, overall total, exclusion of zero-count requests, and descending order. Fetch only the metadata fields needed for returned rows using bounded raw reads.
2. Bound concurrent expensive work. Admit a measured number of summary jobs per process with a bounded queue and short deadline. Reject excess work promptly with a retryable response. Release slots when server work ends, including error paths.
3. Give the portal one fetch trigger per committed filter. Use stable primitive dependencies, debounce edits, deduplicate in-flight calls, and disable redundant Refresh actions while loading. Abort stale browser requests. Server-side database cancellation requires separate support and verification.
4. Bound affected lists and narrow their payloads. Apply approval filtering and pagination in SQL before materializing the approved list. Keep report text on a detail or export path where needed.

   After profiling representative data and traffic, lower the 20,000 default and 40,000 maximum and coordinate the changes with portal pagination. Review ratings payload fields, including joined data that can inflate a page. The incident request’s requested and effective page sizes are unknown.

Health checks, a supervised restart with backoff, and heap-cap sizing are mitigations. Current `systemctl show` reports `Restart=no`, with incident-time settings unknown. A larger heap may buy headroom if the host can support it. Restart policy may shorten downtime. Both leave unbounded allocations possible.

## Diagnostics

- Emit structured `request.start`, `request.stage`, `request.end`, and `request.aborted` events with `requestId`, route, sanitized filter presence, pseudonymous caller correlation, PID, build SHA, elapsed time, and stage row counts. Mark each summary helper’s completion and record response size from existing HTTP instrumentation or byte counters.
- Record `heapUsed`, `heapTotal`, `rss`, `external`, `arrayBuffers`, V8 heap limit, and `inFlight`. Capture cheap periodic memory and event-loop-delay summaries. Omit headers, tokens, IP addresses, PII, and payloads. Avoid serializing responses again to measure bytes. Set rotation, retention, access, and disk limits.
- Make row counts structured fields and configure Winston to emit them. Its current `printf` uses the message and optional stack, so separately passed scalars disappear from `requestsArray.length` and `Approved articles count`. `api/src/modules/logger.ts:57–76`, `api/src/modules/articles.ts:140, 194`.
- Fatal OOM can bypass JavaScript catches and `finally`. If future diagnostics are enabled, capture Node fatal-error reports outside the request path with restrictive access, disk quotas, and privacy review. Reserve heap snapshots for supervised staging reproduction because they pause execution and can roughly double heap demand.

## Missing evidence and future validation

Missing evidence includes historical build IDs and runtime settings, correlated request stages and caller identifiers, date-filter presence and values, heap trends and allocation profiles, database timing, kernel and cgroup records, and recovery timestamps.

- Compare old and new summary outputs on sanitized fixtures covering absent and boundary dates, multiple approvals, false approval flags, manual articles, and tied counts.
- In staging, benchmark single and six-way summary traffic alongside approved and ratings requests on representative data. Measure peak heap and RSS, event-loop delay, latency, query rows, and response bytes. Verify bounded admission, prompt overload responses, and recovery after traffic subsides.
- Check portal mount, rapid date edits, Refresh, and navigation. Verify deduplication and stale-response handling, then separately measure whether aborted requests stop database work. Check list pagination for gaps and duplicates. Exercise fatal-report capture and restart behavior in staging before relying on either.

## Read-only log checks

Run these on the host with retained logs. The application log filter omits the Excel payload.

```sh
journalctl -u newsnexus12-api.service --since '2026-11-26 13:50:00 UTC' \
  --until '2026-11-26 13:57:00 UTC' --no-pager --utc -o short-iso |
  rg 'with-ratings|/articles/approved|table-approved-by-request|Mark-Compact|heap out of memory|ABRT|core-dump'

rg -n '2026-11-26 13:5[3-6]:[0-9]{2}.*(POST /articles/table-approved-by-request|articlesArray\.length|approvedArticlesArrayModified\.length|requestsArray\.length|Approved articles count)' \
  /home/limited_user/logs/NewsNexus12API.log

rg -n -o '2026-(10-08|11-18|11-26) [0-9:]+.*Backup directory:' \
  /home/limited_user/logs/NewsNexus12API{,1}.log

journalctl -k --since '2026-11-26 13:50:00 UTC' \
  --until '2026-11-26 13:57:00 UTC' --no-pager --utc |
  rg -i 'out of memory|oom-kill|killed process'
```