---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Mac and server environments

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The Mac checkout is the source for code context and flat exports. The project identifies nn12dev and nn12prod as Ubuntu hosts with separate databases. Runtime claims need a snapshot of the relevant host and observation date.

| Environment | Role | Repository location or account |
| --- | --- | --- |
| Mac | Author and export | /Users/nick/Documents/NewsNexus12 |
| nn12dev | Default server questions and full snapshot | limited_user per PRD, verify live checkout |
| nn12prod | Production-specific facts | Deployment runbook and weekly unit use /home/limited_user/applications/NewsNexus12 |

Sources: `docs/20261214_voice_chat_agent_prd_v04.md`, `ops/systemd/newsnexus-weekly-flow-02.service`.
