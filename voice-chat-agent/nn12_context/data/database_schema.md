---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Article data relationships

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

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

Sources: `db-models/src/models/_associations.ts`, `worker-python/src/modules/ai_approver_v02/repository.py`.
