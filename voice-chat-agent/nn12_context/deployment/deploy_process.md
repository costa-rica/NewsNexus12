---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Production deployment

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The production runbook describes deploying main under the application account. It calls for checking the checkout and actual unit names before changing services. The four runtime processes are restarted after dependencies, builds and deployment checks pass.

1. Confirm the expected host, branch, clean checkout and service names. Fast-forward main and stop if branches diverge.
2. Follow the runbook’s stop, install, build, lint, audit and browser dependency checks.
3. Start Python worker, Node worker, API and portal. Verify unit states, effective working directories and smoke checks.
4. Record the deployed revision and observed result. Current deployment status belongs in the server snapshot.

Sources: `docs/20260524_NN12PROD_DEPLOYMENT_HERMES_INSTRUCTIONS.md`, `package.json`.
