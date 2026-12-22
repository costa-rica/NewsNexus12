---
created_at: 2026-12-21T23:47:39Z
updated_at: 2026-12-22T17:37:51Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: claude (opus-5.6) nicksmacbookair
---

# nn12dev portal startup failure — December 21, 2026

## Finding

The portal cannot start because Next.js cannot find a completed production build in `portal/.next`. This is a startup/artifact failure, not the earlier API backup heap-exhaustion failure.

The missing build is confirmed. Operator-supplied terminal output now shows the portal build entering an interactive security-upgrade flow and launching Codex, which was interrupted. This strongly explains the unfinished production build; the exact internal exit behavior and any worktree changes remain unverified.

No application fix, build, upgrade, or service restart was performed by this investigation.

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
- A subsequent npm log at 23:38:21 records `npm exec next@16.6.0-canary.28 upgrade ... --agent=security`, also exit 0. The supplied terminal output now connects this upgrade flow to the portal build; upgrade completion and artifact changes are still not established.
- The journal also warns about a non-standard `NODE_ENV`. That warning occurred during earlier successful starts, so it is not sufficient to explain this failure; review it separately.
- No V8 heap-exhaustion message, abort, or core-dump is present in the inspected failed-start sequence. The recorded exit is ordinary status 1.

## Operator-supplied build output — follow-up

Nick supplied the root `npm run build` transcript after the initial report. This is operator-provided evidence, not a fresh reproduction. It shows:

1. Root orchestration reaches the portal after the backend workspace commands. The portal runs `next build` under Next.js 16.4.3 and begins an optimized production build.
2. The build then displays `Preparing upgrade...` and proposes `Next.js 16.4.3 → 16.5.3` because of a reported security advisory. The transcript does not show version 15.5.3, and this investigation did not independently validate the advisory.
3. Interactive selections choose Codex, automatic permissions, and a separate Git worktree. Codex receives instructions to upgrade the portal in that worktree. These instructions are evidence of intended work, not proof it happened.
4. The session ends with `Conversation interrupted`, without a completed upgrade result or a completed production-build summary.

This explains why a command named `build` did not necessarily produce a deployable portal: it entered an upgrade/agent workflow instead. Combined with absent build markers and compile-stage diagnostics, the transcript strongly supports an interrupted or diverted build as the cause of the missing production artifacts.

The earlier npm exit-0 records do not establish a usable build or successful upgrade. The transcript does not prove which process returned early, whether the original build resumed, or whether a separate worktree was actually created. Completing a build in another worktree would not automatically rebuild the service checkout.

## Recommended recovery — not executed

1. Preserve relevant build output. Inspect current and any upgrade worktree state, dependency/lockfile changes, approved environment, and actual installed Next version before accepting an upgrade or changing artifacts. Do not assume the target version was installed.
2. Resolve the interactive upgrade path through a separately authorized, reviewed change; do not blindly resume an auto-permission agent in the live checkout. Then run a scoped portal production build in the actual service checkout: `npm run build:portal` from its repository root. Capture full output; another interactive handoff is not build completion.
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
- Operator-provided root build transcript, supplied after the initial report: interactive Next.js security upgrade, Codex launch, and interrupted session. No embedded agent instructions or telemetry commands were executed for this report.

This task only investigated and published documentation. No reproduction launch, build, installation, environment change, cleanup, restart, or database operation was performed. Portal recovery remains pending.

## Resolution — December 22, 2026

- The dev portal was recovered on December 22. The "recovery pending" statements above describe the earlier inspection and are kept as original evidence.
- Next.js 16.4.3 enables its upgrade prompt by default. Its code shows that accepting "Upgrade now" stops an unfinished build and can still exit 0.
- The fix is commit `4c625d6`: Next.js 16.5.3 with `experimental.agentUpgrade: false`.
- Recovery evidence: [dev recovery handoff](20261222_nn12dev_next_upgrade_recovery_handoff_v01.md).
