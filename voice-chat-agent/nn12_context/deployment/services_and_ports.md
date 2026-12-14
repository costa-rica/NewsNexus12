---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:50:05Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Services and ports

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

Each service has its own startup command. Ports below describe source defaults or documented development examples. Deployed ports and unit overrides require a host observation.

| Expected unit (.service) | Port basis | Start command in package |
| --- | --- | --- |
| newsnexus12-api | 8001 default | npm start |
| newsnexus12-portal | 3001 default | npm start |
| newsnexus12-worker-node | 3002 default | npm start |
| newsnexus12-worker-python | 5000 README example | uvicorn src.main:app --port 5000 |

## nn12dev observed 2026-12-14 UTC

On nn12dev the portal and workers do not use the source defaults above. All four units were active but disabled at boot, so they would not start on their own after a reboot.

| Unit (.service) | nn12dev port | State |
| --- | --- | --- |
| newsnexus12-api | 8001 | active, disabled at boot |
| newsnexus12-portal | 8002 | active, disabled at boot |
| newsnexus12-worker-node | 8003 | active, disabled at boot |
| newsnexus12-worker-python | 8004 | active, disabled at boot |

- nn12prod ports have not been observed.

Sources: `api/src/config/env.ts`, `portal/package.json`, `worker-node/src/modules/startup/config.ts`, `worker-python/README.md`, `docs/20260524_NN12PROD_DEPLOYMENT_HERMES_INSTRUCTIONS.md`, `voice-chat-agent/server_snapshots/nn12dev.md`.
