---
created_at: 2026-12-21T23:47:39Z
updated_at: 2026-12-21T23:47:39Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12dev
---

# nn12dev portal startup failure — December 21, 2026

## Finding

The portal cannot start because Next.js cannot find a completed production build in `portal/.next`. This is a startup/artifact failure, not the earlier API backup heap-exhaustion failure.

The missing build is confirmed. Why the latest build left incomplete artifacts, or whether a later operation removed completed artifacts, remains unverified. No application fix, build, or service restart was performed during this investigation.

## Verified evidence

Host: `nws-nn12dev`. Inspection: December 21, approximately 23:46–23:48 UTC. Repository was clean on `main`, synchronized with `origin/main` at `0bc5a5d` before this report.

| UTC | Evidence |
|---|---|
| 20:16:10 | Earlier portal process became ready on port 8002 and subsequently served the login page. |
| 23:38:06 | npm recorded `run build --workspace newsnexus12portal`; that npm log records exit 0. |
| 23:38:13 | `.next/diagnostics/build-diagnostics.json` last modified; content says `buildStage: compile`. |
| 23:38:20 | `.next` directory last modified. Directory timestamps alone do not identify the responsible command. |
| 23:42:16–18 | Previous portal process stopped cleanly through systemd. |
| 23:42:28 | Portal start attempted through `npm start`. |
| 23:42:30 | Next.js emitted the missing-production-build error; npm/systemd recorded exit status 1. |
| Inspection | Portal remained failed; direct HTTP connection to port 8002 was refused. API and both worker services were active. |

The decisive journal message is:

> Error: Could not find a production build in the '.next' directory. Try building your app with 'next build' before starting the production server.

- Unit: `newsnexus12-portal.service`; Linux user: `limited_user`.
- Working directory: `/home/limited_user/applications/NewsNexus12/portal`.
- Start command: `/usr/bin/npm start`; package script: `next start -p ${PORT:-3001}`. Journal confirms port 8002 and Next.js 16.4.3.
- `.next` and `.next/server` exist; `.next/BUILD_ID` and `.next/build-manifest.json` do not.
- The retained diagnostics indicate compilation, not a completed production build. They are supporting evidence, not proof of a particular compiler error.
- No matching `next build` process was identified in the process snapshot. An unrelated Next server exists elsewhere; its presence does not make this portal healthy.
- `Restart=no` explains why the failed start has not automatically recovered.

The earlier `Ready` message at 23:42:29 was followed immediately by the fatal startup error. It is not evidence of a healthy completed launch.

## Interpretation and remaining uncertainty

- `portal/package.json` requires a production build for `npm start`; starting the service does not build the application.
- Root `build:backend` excludes portal; root `build:portal` targets it explicitly. Rebuilding the backend alone cannot supply the missing portal build.
- The 23:38 portal build npm log reports success, but does not contain compiler stdout/stderr. Its exit status conflicts with the later missing required artifacts; exit 0 alone was not an adequate deployment gate.
- A subsequent npm log at 23:38:21 records `npm exec next@16.6.0-canary.28 upgrade ... --agent=security`, also exit 0. This investigation did not establish its initiator, effects, or causal relationship. Do not infer that an upgrade caused the missing build from timing alone.
- The journal also warns about a non-standard `NODE_ENV`. That warning occurred during earlier successful starts, so it is not sufficient to explain this failure; review it separately.
- No V8 heap-exhaustion message, abort, or core-dump is present in the inspected failed-start sequence. The recorded exit is ordinary status 1.

## Recommended recovery — not executed

1. Preserve relevant build output and review the current clean checkout, build identity, approved environment, installed Next version, and any upgrade activity before changing artifacts.
2. With separate authorization, run a scoped portal production build from the repository root: `npm run build:portal`. Capture the full output and avoid an unnecessary root/backend build.
3. Require a successful build plus a nonempty `portal/.next/BUILD_ID` and expected production manifests. Confirm the runtime Linux user can traverse/read the resulting artifacts. Do not accept an npm exit code alone as the success gate.
4. Start only `newsnexus12-portal.service` using its established allowed service-control command. Check the journal after startup, local port 8002, and the external portal. Do not restart API or workers for this artifact issue.
5. If artifacts are still incomplete despite reported build success, inspect the captured compiler/upgrade output before repeating builds or installs. Do not mask the failure with repeated service starts.

A portal build still consumes shared host resources; consider any active worker workload before authorizing it. Production was not inspected and this report makes no production diagnosis.

## Evidence references and scope

- `journalctl -u newsnexus12-portal.service --since '2026-12-21 20:00:00 UTC' --no-pager`.
- `systemctl show newsnexus12-portal.service` for execution identity, timestamps, result, and restart policy.
- `portal/package.json`, root `package.json`, `portal/next.config.ts`, and file-presence/metadata checks under `portal/.next`.
- `/home/nick/.npm/_logs/2026-12-21T23_38_06_254Z-debug-0.log`, the subsequent 23:38:21 npm log, and `/home/limited_user/.npm/_logs/2026-12-21T23_42_28_511Z-debug-0.log`.
- Direct read-only HTTP check of `http://127.0.0.1:8002/` and systemd state checks for API/workers.

This task only investigated and published documentation. No reproduction launch, build, installation, environment change, cleanup, restart, or database operation was performed. Portal recovery remains pending.
