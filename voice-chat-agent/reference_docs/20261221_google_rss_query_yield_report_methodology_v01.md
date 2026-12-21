---
created_at: 2026-12-21T23:43:29Z
updated_at: 2026-12-21T23:45:08Z
created_by: codex (gpt-6.1-sol) nws-nn12prod
modified_by: hermes (gpt-6.1-sol) nws-nn12prod
---

# Google RSS Query Yield Report: Methodology and Feature Discussion

## 1. Purpose and scope

This report documents the delivered spreadsheet’s methodology, evidence, limitations, and proposed product direction. Hermes collected the evidence; Codex drafted this handoff solely from the supplied evidence and script.

- This is retrospective documentation and a feature discussion handoff.
- It does not authorize implementation, ingestion, deployment, scheduling, or dependency installation.
- No tools, commands, database queries, or filesystem edits were performed by Codex while drafting.
- No `flat_export` generation is included.

The supplied repository baseline is clean `main` at `97ccb019928fd3f2b8936fd2a008e3deb5c7a4a3`. The earlier `git pull --ff-only` was already up to date.

The report’s two intended destinations must contain byte-identical Markdown:

- `docs/20261221_google_rss_query_yield_report_methodology_v01.md`
- `voice-chat-agent/reference_docs/20261221_google_rss_query_yield_report_methodology_v01.md`

Repository source references below use repo-root-relative paths in inline code, so they remain understandable from either location.

## 2. Delivered workbook and interpretation

The original request was to copy the input workbook and add each query’s saved-article count.

- Input: `AutomatedRequestsGoogleNewsRss04.xlsx`
- Delivered output: `AutomatedRequestsGoogleNewsRss04_20261221_report.xlsx`
- The output was copied into Hermes’s document cache for Telegram delivery.
- The original source workbook remained unchanged.

The `template_query_parameters` sheet retains its six original columns, in order:

1. `id`
2. `and_keywords`
3. `and_exact_phrases`
4. `or_keywords`
5. `or_exact_phrases`
6. `time_range`

Numeric `saved_article_count` is appended in column G. `Query_Status` contains `id`, `status`, `saved_article_count`, and `note`. `Report_Info` records provenance, reconciliation totals, and interpretation rules.

The workbook does not enumerate individual article titles or article IDs. Counts represent articles attributed as newly saved during ingestion, rather than every RSS candidate returned.

Deduplication makes attribution order-dependent: an earlier query can save an article that a later query also finds. A zero count can represent successful execution with no new articles, failure, or skipping. Consult `Query_Status`; raw yield is not an independent quality or coverage measure.

## 3. Historical execution and reconciliation

The workbook was originally generated at `2026-12-21T16:24:46.371291Z` for weekly flow `12`, RSS job `0328`.

| Evidence | Recorded value |
| --- | --- |
| Job start | `2026-12-18T13:02:36.024Z` |
| Job end | `2026-12-19T21:31:53.678Z` |
| Ending reason | `queries_exhausted` |
| Query rows | 2,066 |
| Success | 2,002 |
| Failed | 52 |
| Skipped | 12 |
| Saved articles | 14,975 |

The historical database check timestamp is `2026-12-21T16:24:46.371167Z`.

| Historical database reconciliation | Recorded value |
| --- | --- |
| Scoped `NewsApiRequests` rows | 2,054 |
| Request saved-count sum | 14,975 |
| Flow `articleCount` | 14,975 |
| Retained linked `Articles` | 14,975 |

These database findings are preserved in `Report_Info`. They are historical evidence, not fresh database counts from this documentation task.

No query execution was retried and no new RSS request was made to produce or revalidate the report.

## 4. External generator and reproduction boundary

The existing generator is external to the application repository:

- Script: `/home/nick/agents_home/hermes/scripts/google_rss_saved_article_report.py`
- Dedicated interpreter: `/home/nick/agents_home/hermes/projects/rss-report-venv/bin/python`
- Dependencies: `openpyxl`, `psycopg[binary]`, and `python-dotenv`

Dependencies were installed earlier in that dedicated environment, outside application environments. No installation occurred during this documentation task.

The script is not committed by this task and does not automatically exist on another local host. Transferring or porting it is separate future work. Neither the external script nor the workbook needs to be archived in Git for this handoff.

A historical rerun would require authorized server access, the existing script and interpreter, readable configuration and source files, and a unique external output filename under an existing parent directory.

The following is an illustrative reproduction command, not an instruction executed here. Before use, an operator must set `RSS_REPORT_PYTHON`, `RSS_REPORT_SCRIPT`, `RSS_WORKER_ENV`, `RSS_API_ENV`, and `RSS_REPORT_UNIQUE_OUTPUT` to verified paths. The output must be absent and outside the repository.

```sh
"$RSS_REPORT_PYTHON" "$RSS_REPORT_SCRIPT" \
  --repo /home/limited_user/applications/NewsNexus12 \
  --job-id 0328 \
  --flow-id 12 \
  --worker-env "$RSS_WORKER_ENV" \
  --api-env "$RSS_API_ENV" \
  --queue /home/limited_user/project_resources/NewsNexus12/utilities/worker-node/queue-jobs.json \
  --output "$RSS_REPORT_UNIQUE_OUTPUT"
```

Local-only validation is available with `"$RSS_REPORT_PYTHON" "$RSS_REPORT_SCRIPT" --self-test`; it creates and removes temporary external fixtures, does not connect to PostgreSQL, and does not test database integration.

The default output is dated December 21 and refuses overwrite. Job `0328` also has hardcoded timestamp, 2,066-row, and 14,975-article guards. A recurring feature must deliberately parameterize or replace these fixture guards with tests; blindly scheduling the default invocation is unsuitable.

## 5. Selection and query matching

The operator manually selected the latest relevant completed weekly-flow RSS phase and froze explicit flow/job identifiers. The script does not discover the latest job automatically.

`select_job` requires one matching queue job, a completed status, and the correct `endpointName`: `/request-google-rss/start-job`. `validate_job` requires `endingReason == "queries_exhausted"`. This terminal reason does not mean every query succeeded.

`validate_flow_phase` checks `phase4`, matching `progress.rssJobId`, and explicit, consistent completion markers. Conflicting or absent completion evidence fails validation.

`read_source_rows` requires exactly six query columns with the expected headers. Query-cell formulas are rejected. `match_results` establishes one-to-one correspondence using:

- Unique, exact, typed IDs; integer `1` differs from string `"1"`.
- All five semantic fields.
- `None` converted to an empty string.
- Outer whitespace stripped from semantic strings only.

IDs are not trimmed. Matching does not change case, reorder operators, or reinterpret expressions. Duplicate semantic definitions are allowed when their IDs are unique. Missing IDs, extra IDs, duplicate IDs, or semantic mismatches fail.

The source file is not an immutable historical archive. Matching the complete ID set and semantic fields establishes correspondence with the selected queue result; the filename alone does not.

Counts must be nonnegative integers, excluding booleans. Only `success`, `failed`, and `skipped` are accepted. The current script requires failed and skipped rows to have zero saved articles.

## 6. Read-only database cross-check

The generator connects directly through `psycopg`, avoiding ORM startup. It reads database settings from the API environment file and spreadsheet settings from the worker environment file without printing credentials. Environment interpolation is disabled.

`PG_PASSWORD` must exist as a string but may be empty. This describes validation behavior, not a recommendation about credential configuration.

Connection startup applies:

- `default_transaction_read_only=on`
- `statement_timeout=20000`
- `lock_timeout=3000`

The transaction begins explicitly:

```sql
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
```

The required reconciliation is:

```text
sum(queryResults.saved_articles)
= result.articlesAddedCount
= flow.articleCount
= sum(NewsApiRequests.countOfArticlesSavedToDbFromRequest)
= retained linked Articles
```

The request scope is inclusive:

```sql
WHERE r."isFromAutomation" IS TRUE
  AND r."createdAt" >= %s
  AND r."createdAt" <= %s
```

Parameters are the selected job’s start and end timestamps. This scope is neither source-restricted nor a true job foreign-key relationship. Simultaneous automations can contaminate it, and unrelated contributions could coincidentally produce matching totals.

The script discovers the declared `Articles` → `NewsApiRequests` relationship through `pg_constraint`, requiring one unambiguous single-column foreign key. The model identifies `newsApiRequestId`; discovered identifiers are quoted when constructing SQL.

Database checks are aggregate reconciliation. Per-query attribution comes from queue results, without an exact per-query database join.

Historical saved counts can differ from current retained articles after deletion. Requests or linked records may also disappear. The script rejects mismatches; historical ingestion totals should not be rewritten to make them match current retention. Committing this read-only transaction does not write application data.

## 7. Workbook validation and publication

`build_workbook` checks original cell signatures before and after serialization:

- Values and data types.
- Styles and number formats.
- Hyperlinks and comments.

Blank handling canonicalizes absent styles and blank cells through `openpyxl`. These checks do not promise byte-identical workbook output or complete preservation of every Excel feature.

Derived text is forced to literal string cells to prevent spreadsheet formula injection. Existing formulas outside query cells are not evaluated by the report.

Before publication, the generator rereads source and queue bytes and requires equality with the original reads. Full queue equality can fail because an unrelated active job advanced, even when the selected completed job did not change.

`atomic_publish` requires a new external destination, rejects source-path and existing alias conflicts, and requires the parent directory to exist. It writes a temporary workbook, flushes and synchronizes it, exclusively reserves the destination, and atomically replaces that reservation.

Input limits are 128 MiB each for queue and workbook files and 1 MiB per environment file. These limits do not guarantee bounded total memory: parsing and workbook generation occur in memory, and compressed workbook expansion adds overhead.

`Report_Info` includes source and queue SHA-256 hashes, flow/job identity, timing, status counts, database snapshot evidence, and count semantics. Existing exported paths are local metadata, not credentials; future downloadable reports should sanitize private host paths.

## 8. Revalidation evidence and limits

Hermes supplied the following documentation-task checks:

- Reopened the delivered workbook; ZIP CRC testing returned `None`, indicating no detected bad member.
- Compared all 2,066 output counts with retained queue results.
- Compared all original six query values with the current input.
- Confirmed the source byte hash still matched the original report.
- Ran the generator’s `--self-test`; all 14 named checks passed.

Self-tests cover matching and source order, duplicate IDs, semantic mismatches, missing/extra results, invalid counts/statuses, failed nonzero counts, literal strings, zero-status distinctions, formatting, overwrite refusal, and source preservation.

These tests contain no database integration coverage. Revalidation does not independently reconstruct historical ingestion or refresh database reconciliation.

During documentation work, no database queries, ingestion, scheduler changes, builds, or service control occurred. Only the two Markdown documents are authorized deliverables.

## 9. Proposed feature discussion

Everything in this section is proposed.

Start with an authenticated, on-demand per-flow export for fully eligible completed RSS jobs, using read-only ingestion queries. An optional completion trigger could follow later. Reporting should use captured results without rerunning collection or issuing additional provider requests.

Generating an artifact or recording a report job can require filesystem or reporting-metadata writes. Those proposed writes must be explicitly scoped; “read-only” here describes access to ingestion data, not a promise that report generation has no side effects.

An asynchronous report job should run outside the API request thread with bounded resources. Its status should remain separate from the RSS business lifecycle: report failure must not change a completed ingestion job into a failed ingestion job.

Durable provenance should include:

- Versioned per-job query snapshots and results.
- Explicit flow, job, attempt, and query identity.
- Input workbook bytes or a retained immutable reference plus hash.
- Per-query request foreign keys, with article linkage considered separately.
- Report format and counting-definition versions.

Preserve failed, not-reached, skipped, retry, cancellation, and partial-save outcomes. The current script rejects nonzero failed/skipped counts; production design must explicitly address partial commits and errors rather than inherit that restriction unquestioned.

Partial or circuit-breaker termination should produce an explicit eligibility outcome or separately labeled report. It must not masquerade as the same complete report. No invisible retries or extra provider requests should occur; provider restrictions and backoff remain applicable.

Keep immutable saved-at-ingest metrics separate from current-retained metrics. Weekly comparisons require consistent definitions, query snapshots, execution order, and deduplication context. Avoid ranking query quality by raw saved yield alone.

Proposed controls include authenticated downloads, authorization checks, retention rules, sanitized permitted notes, safe output paths, formula protection, and frontend metadata without secrets or private host paths.

Use an idempotency key incorporating flow, job, attempt, report version, and input snapshot. Atomic publication and cleanup should prevent duplicate scheduler outputs and disk leaks.

Tests should cover overlapping jobs, deletion, retries, partial query commits, error semantics, count mismatches, provenance/version mismatches, changed snapshots, formula injection, oversized inputs, and source/queue changes.

## 10. Local implementation discussion pointers

The supplied evidence identifies these inspected sources:

- `worker-node/src/modules/jobs/requestGoogleRssJob.ts`: `GoogleRssQueryResult`, `savedThisRequest` accumulation, and final result updates.
- `worker-node/src/routes/requestGoogleRss.ts`: job submission.
- `ops/src/weekly-flow-02/sequelizePersistence.ts`: flow RSS progress persistence.
- `db-models/src/models/NewsApiRequest.ts`: request saved-count fields.
- `db-models/src/models/Article.ts`: article/request linkage.

A local agent can discuss lifecycle integration, durable identity, metric definitions, and proposed download behavior from this handoff and those files. No report-download endpoint is established by this evidence. External script transfer and implementation remain separate future decisions.

## Open Questions

### 1. Manual or automatic reports

Should the initial feature provide on-demand downloads only, or also generate reports automatically after eligible RSS completion?

#### Operator Response

### 2. Retention metric semantics

Should downloads show immutable saved-at-ingest counts alone, or also separately labeled current-retained counts?

#### Operator Response

### 3. Partial execution support

Should the first release support partial, cancelled, and circuit-breaker executions, or restrict eligibility to fully exhausted query runs?

#### Operator Response

### 4. Report history

How long should input snapshots and generated report versions remain available, and should users access earlier versions?

#### Operator Response