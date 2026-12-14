---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Repository map

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The root coordinates JavaScript workspaces. The Python service has its own dependency list and entry point. Operations and database maintenance live beside the services they support.

```text
NewsNexus12/
├── api/src/            HTTP routes and middleware
├── portal/src/app/     dashboard and sign-in pages
├── worker-node/src/    queue and collection jobs
├── worker-python/src/  FastAPI routes and analysis modules
├── db-models/src/      shared Sequelize models
├── db-manager/src/     maintenance CLI and import/export
├── ops/               src/ coordinator and systemd/ units
├── docs/              repository rules and runbooks
└── VoiceChatAgent/     voice project materials
```

Sources: `package.json`, `worker-python/requirements.txt`.
