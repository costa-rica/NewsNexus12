---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Portal request path

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

A dashboard action sends an HTTP request to the configured API. In normal authenticated operation the API verifies the bearer token and resolves its user ID. The selected route then reads or writes records or forwards a job request to a worker.

```mermaid
sequenceDiagram
 participant P as Portal
 participant A as API
 participant D as PostgreSQL
 participant W as Worker
 P->>A: Protected request with bearer token
 A->>D: Resolve authenticated user
 A->>W: Forward automation request
 W-->>A: Job response
 A-->>P: Result or error
```

Sources: `api/src/modules/userAuthentication.ts`, `api/src/routes/automations/ai-approver-v02.ts`, `portal/src/app`.
