---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:18:17Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Mac and server environments

Inspected commit `7158c0355066` · Built 2026-12-19 UTC

The Mac checkout is the source for code context and flat exports. The project identifies nn12dev and nn12prod as Ubuntu hosts with separate databases. Runtime claims need a snapshot of the relevant host and observation date.

| Environment | Role | Repository location or account |
| --- | --- | --- |
| Mac | Author and export | /Users/nick/Documents/NewsNexus12 |
| nn12dev | Default server questions and full snapshot | /home/limited_user/applications/NewsNexus12, services run as limited_user (observed 2026-12-18) |
| nn12prod | Production-specific facts | Deployment runbook and weekly unit use /home/limited_user/applications/NewsNexus12 |

- nn12dev runs Ubuntu 24.04, Node.js v24.24.0 and Python 3.12 for worker-python, per its 2026-12-18 snapshot.
- nn12dev memory: about 7.8 GiB RAM and 8 GiB swap. The API has no explicit heap setting, so Node's default applies; a standalone default probe reported 2,240 MiB. That is not a live API measurement, since the API was stopped.
- nn12prod heap limit, RAM, swap and data size have not been observed. The November 26 crash report shows V8 failing at about 2,047 MiB in use, which suggests prod also runs near the default, but that is unconfirmed.

Sources: `docs/20261214_voice_chat_agent_prd_v04.md`, `ops/systemd/newsnexus-weekly-flow-02.service`, `voice-chat-agent/server_snapshots/nn12dev.md`.
