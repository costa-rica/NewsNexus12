---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:36:27Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Article data relationships

Inspected commit `e2a89743886b` · Built 2026-12-19 UTC

An article is the common parent of content, state assignments and review records. Reports attach through contract rows. AI Approver V02 stores its own runs and predictions so an automated decision can be distinguished from an editorial approval.

```mermaid
erDiagram
 Article ||--o{ ArticleContents02 : contains
 Article ||--o{ ArticleStateContract02 : classified
 Article ||--o{ ArticleApproved : reviewed
 Article ||--o{ ArticleReportContract : included
 Report ||--o{ ArticleReportContract : collects
 Article ||--o{ AiApproverArticlePredictionV02 : scored
```
- AiApproverRunsV02 records execution. AiApproverArticlePredictionsV02 stores model decisions. AiApproverPromptVersionsV02 tracks the prompt used.

## nn12prod size observed 2026-12-19 UTC

The production database was 1.16 GiB across 32 tables. Sizes include indexes; row counts are exact. ArticleEmbeddings is excluded from backups.

| Table | Size on disk | Rows |
| --- | --- | --- |
| ArticleContents02 | 414 MB | 145,751 |
| ArticleDuplicateAnalyses | 214 MB | 0 |
| Articles | 212 MB | 304,677 |
| NewsApiRequests | 112 MB | 194,341 |
| ArticleEntityWhoCategorizedArticleContracts | 95 MB | 452,375 |
| ArticleStateContracts02 | 57 MB | 183,334 |
| AiApproverArticlePredictionsV02 | 36 MB | 62,893 |
| ArticleEmbeddings | 26 MB | 11,931 |
| NewsApiRequestWebsiteDomainContracts | 23 MB | 255,594 |
| ArticleIsRelevants | 23 MB | 205,019 |

Sources: `db-models/src/models/_associations.ts`, `worker-python/src/modules/ai_approver_v02/repository.py`, `voice-chat-agent/server_snapshots/nn12prod.md`.
