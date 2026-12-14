---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# RSS collection and content

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The RSS route starts a queued collection job. Feed entries provide article candidates while content retrieval supplies the page text for downstream use. ArticleContents02 tracks content separately from the article row.

1. Follow /request-google-rss/start-job into requestGoogleRssJob.ts.
2. Check collection results and content status separately when diagnosing missing text.
3. Follow /article-content-scraper-02 for the retrieval workflow and queue-info for execution status.

Sources: `worker-node/src/routes/requestGoogleRss.ts`, `worker-node/src/modules/jobs/requestGoogleRssJob.ts`, `worker-node/src/app.ts`, `db-models/src/models/ArticleContents02.ts`.
