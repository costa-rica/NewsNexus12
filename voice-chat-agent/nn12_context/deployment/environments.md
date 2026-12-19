---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:36:27Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Mac and server environments

Inspected commit `e2a89743886b` · Built 2026-12-19 UTC

The Mac checkout is the source for code context and flat exports. The project identifies nn12dev and nn12prod as Ubuntu hosts with separate databases. Runtime claims need a snapshot of the relevant host and observation date.

| Environment | Role | Repository location or account |
| --- | --- | --- |
| Mac | Author and export | /Users/nick/Documents/NewsNexus12 |
| nn12dev | Default server questions and full snapshot | /home/limited_user/applications/NewsNexus12, services run as limited_user (observed 2026-12-18) |
| nn12prod | Production-specific facts | /home/limited_user/applications/NewsNexus12, services run as limited_user (observed 2026-12-19) |

- nn12dev runs Ubuntu 24.04, Node.js v24.24.0 and Python 3.12 for worker-python, per its 2026-12-18 snapshot.
- nn12dev memory: about 7.8 GiB RAM and 8 GiB swap. The API has no explicit heap setting, so Node's default applies; a standalone default probe reported 2,240 MiB. That is not a live API measurement, since the API was stopped.
- nn12prod runs Ubuntu 24.04, Node.js v24.22.3, Python 3.12 and PostgreSQL 16, per its 2026-12-19 snapshot.
- nn12prod memory: about 7.8 GiB RAM and 8 GiB swap, with about 326 MiB of swap in use when observed. The API has no explicit heap setting; the same standalone default probe reported 2,240 MiB. The running API's own environment could not be read, so its live heap limit is not directly measured.
- Heap comparison: both hosts use Node's default limit on the same memory, so dev does not appear to need a heap override to match prod. Node patch versions differ. The November 26 crash failed at about 2,047 MiB in use, consistent with that default.

| | nn12prod (Dec 19) | nn12dev (Dec 18) |
| --- | --- | --- |
| Heap setting / default probe | none / 2,240 MiB | none / 2,240 MiB |
| Node | v24.22.3 | v24.24.0 |
| RAM / swap | 7.8 GiB / 8 GiB | 7.8 GiB / 8 GiB |
| Database size | 1.16 GiB | not observed |

Sources: `docs/20261214_voice_chat_agent_prd_v04.md`, `ops/systemd/newsnexus-weekly-flow-02.service`, `voice-chat-agent/server_snapshots/nn12dev.md`, `voice-chat-agent/server_snapshots/nn12prod.md`.
