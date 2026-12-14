---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Article lifecycle

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Collection creates article records and tracks content retrieval. Semantic scoring and state assignment enrich candidates for review. An editor can approve articles for reports, and maintenance jobs remove records according to cleanup criteria.

1. Follow the RSS job and article-content-scraper-02 for ingest.
2. Follow ops phases 5–7 for scores, state assignment and advisory predictions.
3. Follow the API article approval route for the human decision and report contracts for inclusion.
4. Inspect db-manager deletion modules for retention rules before discussing a specific record.

Sources: `worker-node/src/modules/jobs/requestGoogleRssJob.ts`, `ops/src/weekly-flow-02/phases`, `api/src/routes/articles.ts`, `db-manager/src/modules/deleteArticles.ts`.
