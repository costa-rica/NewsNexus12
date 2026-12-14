---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# AI Approver V02

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The operator can preview candidates and start a run through the API proxy. Weekly flow also invokes this workflow in phase 7. Its approved or irrelevant prediction is advisory; editorial approval is a separate action.

1. Preview selects candidates and supplies a time-limited token. Start validates the preview and enqueues work.
2. Inspect latest or named run status to distinguish completion, cancellation and failure.
3. The repository writes run and prediction records. The API article approval route writes human approval records.

Sources: `api/src/routes/automations/ai-approver-v02.ts`, `worker-python/src/routes/ai_approver_v02.py`, `worker-python/src/modules/ai_approver_v02/repository.py`.
