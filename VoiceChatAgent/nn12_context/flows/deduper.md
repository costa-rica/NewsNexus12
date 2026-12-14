---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Duplicate analysis

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The Python deduper accepts jobs across articles or for a particular report. Its processing modules compare URLs, content hashes and embeddings and incorporate state information. Weekly phase 1 clears duplicate-analysis results before later processing.

- Follow deduper.py for enqueue, status and cancellation routes.
- The clear-db-table route delegates to job_manager.run_clear_table and reports whether clearing succeeded.
- Clearing analysis results and deleting article records are distinct operations.

Sources: `worker-python/src/routes/deduper.py`, `worker-python/src/modules/deduper/processors`, `ops/src/weekly-flow-02/phases/01_clearDuplicateAnalyses.ts`.
