---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Python worker

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Uvicorn serves the FastAPI application at src.main:app. The application registers routes for the deduper, embeddings, location scoring, AI Approver V02 and queue information. Analysis modules separate orchestration, database access and processing.

- Deduper compares articles using URL, text hash and embedding evidence.
- AI Approver V02 manages previews, queued runs and persisted predictions.
- Inspect src/modules/queue for execution and job status.

Sources: `worker-python/requirements.txt`, `worker-python/src/main.py`, `worker-python/src/modules/queue`, `worker-python/src/modules/deduper`.
