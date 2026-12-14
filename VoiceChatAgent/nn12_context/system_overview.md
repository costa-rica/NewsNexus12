---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# NewsNexus12 at a glance

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Editors use the portal to review articles gathered from news feeds. The API serves the portal and forwards analysis work to workers. The operations coordinator runs the weekly sequence against the same article data.

```mermaid
flowchart LR
 Portal --> API --> PostgreSQL
 API --> NodeWorker --> PostgreSQL
 API --> PythonWorker --> PostgreSQL
 Ops --> NodeWorker
 Ops --> PythonWorker
 Ops --> DBManager --> PostgreSQL
 NodeWorker --> GoogleNews
 PythonWorker --> Codex
```

Sources: `api/src/app.ts`, `worker-node/src/app.ts`, `worker-python/src/main.py`, `ops/src/weekly-flow-02/coordinator.ts`.
