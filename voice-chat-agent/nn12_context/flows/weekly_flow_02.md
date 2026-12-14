---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Weekly article flow

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The weekly coordinator clears old duplicate analyses, backs up the database and trims old articles before collecting more. It then scores articles, assigns states and runs AI Approver V02. Persisted phase progress determines whether the next invocation starts over or continues.

```mermaid
flowchart LR
 Clear --> Backup --> Trim --> RSS --> Score --> States --> Predictions
```
- Automatic selection starts fresh for a completed run, a run that never completed phase 3, or a run started more than 72 hours ago.
- Explicit continuation requires an incomplete run that passed phase 3. The automatic age cutoff does not apply to that selection.
- Phase 7 distinguishes verified success from a typed zero-work response. A launched job alone does not establish completion.

Sources: `ops/src/weekly-flow-02/runSelection.ts`, `ops/src/weekly-flow-02/coordinator.ts`, `ops/src/weekly-flow-02/phases/07_runAiApproverV02.ts`.
