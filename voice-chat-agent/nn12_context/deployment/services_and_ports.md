---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-19T16:18:17Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Services and ports

Inspected commit `7158c0355066` · Built 2026-12-19 UTC

Each service has its own startup command. Ports below describe source defaults or documented development examples. Deployed ports and unit overrides require a host observation.

| Expected unit (.service) | Port basis | Start command in package |
| --- | --- | --- |
| newsnexus12-api | 8001 default | npm start |
| newsnexus12-portal | 3001 default | npm start |
| newsnexus12-worker-node | 3002 default | npm start |
| newsnexus12-worker-python | 5000 README example | uvicorn src.main:app --port 5000 |

## nn12dev observed 2026-12-18 UTC

On December 18 every NewsNexus12 unit on nn12dev was stopped and disabled at boot. On December 14 the four runtime units had been running. Why they stopped was not investigated. Ports were last observed on December 14; on nn12dev the portal and workers do not use the source defaults above.

| Unit (.service) | nn12dev port (Dec 14) | State (Dec 18) |
| --- | --- | --- |
| newsnexus12-api | 8001 | stopped, disabled |
| newsnexus12-portal | 8002 | stopped, disabled |
| newsnexus12-worker-node | 8003 | stopped, disabled |
| newsnexus12-worker-python | 8004 | stopped, disabled |
| newsnexus12-db-manager | none | stopped, disabled; timer enabled with no next run |
| newsnexus-weekly-flow-02 | none | stopped, disabled; timer not installed |

- nn12prod ports have not been observed.

Sources: `api/src/config/env.ts`, `portal/package.json`, `worker-node/src/modules/startup/config.ts`, `worker-python/README.md`, `docs/20260524_NN12PROD_DEPLOYMENT_HERMES_INSTRUCTIONS.md`, `voice-chat-agent/server_snapshots/nn12dev.md`.
