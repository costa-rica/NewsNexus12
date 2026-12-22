---
created_at: 2026-12-22T17:32:40Z
updated_at: 2026-12-22T17:37:51Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: claude (opus-5.6) nicksmacbookair
---

# Dev portal recovery: Mac agent review handoff

## Verdict and purpose

The dev portal startup incident appears resolved. The approved branch produced a completed production build, all four runtime services started, and local readiness checks passed. Nick subsequently reported: “It seems to be working.” This does not establish that every dependency advisory or application workflow is resolved.

Mac workstation coding agent: review this evidence and the fix, complete the checklist below, and archive this handoff after accepting recovery. Do not treat receipt of the report as automatic closure.

This is a dated deployment record, not a request to repeat installation, rebuild, restart services, or perform database operations.

## Deployment identity and baseline

| Item | Observed value |
| --- | --- |
| Host | `nws-nn12dev` |
| Service checkout | `/home/limited_user/applications/NewsNexus12` |
| Deployment date | December 22, 2026, UTC |
| Requested branch | `dev_49_next_security_upgrade` |
| Deployed source commit | `4c625d6349673e73caa91620b994198bafa09d8b` |
| Commit title | `fix: upgrade next to 16.5.3, disable prompt` |
| Shell toolchain | Node `v24.24.0`; npm `11.21.3` |
| Pre-deployment checkout | Clean `main` at `29909e3` |
| Pre-deployment services | Portal failed; API and both workers running |

The requested remote branch was fetched, checked out with tracking, and confirmed current through `git pull --ff-only`. Local and remote source SHAs matched. No local application fix was added on the server.

Related historical diagnosis: [December 21 portal startup failure](20261221_nn12dev_portal_startup_failure_report_v01.md). Its statement that recovery was pending describes that earlier inspection; this handoff records the subsequent recovery. The unrelated API backup incident is not verified or closed by this deployment.

## Fix and completed execution

The executable changes reviewed for this deployment were portal dependency/lockfile updates and `portal/next.config.ts`:

- Next.js and `eslint-config-next` requirements changed from `^16.3.8` to `^16.5.3`.
- `experimental.agentUpgrade: false` disables the interactive upgrade prompt that previously diverted the build.
- No backend source or schema change justified a backend rebuild.

Completed commands and gates:

1. Root `npm ci --no-fund` succeeded; no tracked lockfile churn remained.
2. `npm run build:portal` completed compilation, TypeScript checking, static generation, and final optimization under Next.js `16.5.3`. No interactive upgrade handoff occurred.
3. A nonempty `portal/.next/BUILD_ID` was explicitly verified, rather than relying on exit status alone.
4. After fetching `main`, local `main` was proven fast-forward-only (`0` local-only, `1` remote-only commit) and advanced to `origin/main` without changing the deployment branch. The portal was built again to embed version `12.575.1`.
5. Immediately before service cycling, both actual queue endpoints reported zero queued and zero running jobs:
   - Node: `GET :8003/queue-info/queue_status`.
   - Python: `GET :8004/queue-info/queue-status`.
6. Runtime services were stopped and started using the approved direct `sudo -n /usr/bin/systemctl` commands, not `restart`.

Stop order: API, Node worker, portal, Python worker. Start order: Python worker, Node worker, API, portal.

## Post-start evidence

All four units reported `active/running`, `NRestarts=0`, and activation at `2026-12-22 17:29:25 UTC` in the post-deployment inspection. These are bounded observations, not a long-duration stability guarantee.

| Component | Local GET check | Result |
| --- | --- | --- |
| API | `http://127.0.0.1:8001/` | HTTP 200 |
| Portal login | `http://127.0.0.1:8002/login` | HTTP 200 |
| Node worker | `http://127.0.0.1:8003/health` | HTTP 200 |
| Python worker | `http://127.0.0.1:8004/` | HTTP 200 |

The working tree was clean and synchronized with the requested branch after deployment. The subsequent report commit changes documentation only; it is not the source revision embedded in the running portal.

## Remaining caveats and boundaries

- Root `npm audit --json` reported 39 advisories: 32 moderate, 6 high, and 1 critical. The critical entry was transitive `cross-spawn`, with reported affected range `7.0.0 - 7.1.0`. Dependency paths, exploitability, and remediation were not assessed. No `npm audit fix` was applied.
- Installation emitted deprecation warnings and warnings about six packages with install scripts not yet covered by `allowScripts`. Installation and the portal build still succeeded; backend native-package readiness was not independently exercised beyond HTTP readiness.
- No automated test suite, separate lint run, authenticated browser regression suite, or full worker workflow was executed. Nick's success report is operator feedback, not a documented test matrix.
- The prior report's non-standard `NODE_ENV` warning was not independently resolved or re-investigated during deployment.
- No database maintenance, migration, restore, backup, explicit data-changing test, or workflow trigger was run. Normal startup behavior and existing background activity were not audited for data effects.
- `newsnexus12-db-manager.service` was left untouched and remained inactive. LiteV02 services were not cycled. No environment, Python venv, timer, or proxy configuration was changed.
- Production was neither inspected nor deployed. Dev recovery is not production verification.

## Mac agent review and archive checklist

- [x] Fetch this branch safely and read the repository authority documents before making changes. Review deployed commit `4c625d6` and both lockfiles; do not overwrite unrelated Mac work.
- [x] Confirm the prompt-disable setting is appropriate for the installed Next.js version and that dependency resolution is reproducible. If reproducing a build on the Mac, require completed build stages and a nonempty `.next/BUILD_ID`; record Mac evidence separately from dev evidence.
- [x] Confirm Nick's intended portal checks pass, including login and the pages affected by the incident. Do not infer complete workflow coverage from HTTP 200 alone.
- [x] Triage the remaining audit findings and prior `NODE_ENV` warning. Record each as fixed, not applicable with evidence, or an explicitly tracked/accepted follow-up; do not label the branch security-clean from this report.
- [x] Reconcile the December 21 report's historical recovery-pending status with this recovery record, preserving its original evidence.
- [x] Record the review outcome, date, agent identity, and any follow-up locations here. If the startup/build incident is verified closed and every residual item has a disposition, move this file with `git mv` to `docs/archive/202612/`, retain its filename/frontmatter creation fields, update modification metadata, repair relative links, and commit the archive move.

If review finds a remaining incident blocker, leave this handoff unarchived and describe the blocker. Archival means this handoff has been digested and its scope closed or explicitly handed off; it must not imply all advisories disappeared or production was validated. Keep the earlier report in place unless its archival is separately within the operator's scope.

## Mac Review Outcome

Reviewed 2026-12-22 by claude (opus-5.6) on nicksmacbookair. The startup and build incident is closed for dev.

- Setting: `false` is the documented value for disabling upgrade reminders, and Next.js 16.5.3 still defaults to `security`.
- Mac evidence: a clean portal build produced a nonempty `BUILD_ID`, lint passed, and nine portal routes returned HTTP 200. The API was not running, so login was not tested on the Mac.
- Dependency resolution: `npm ci --dry-run` succeeded on the Mac, and `npm ci` on dev left no lockfile changes.
- Operator check: Nick reported testing the dev website and that it works well. No page-by-page list was recorded.

### Residual Items

- Audit findings: open, not fixed here. The flagged packages are tracked in a separate follow-up session, "Fix remaining npm audit findings". The production deployment guide says to stop on high or critical root findings.
- Non-standard `NODE_ENV` warning: open and not investigated. It does not explain this incident on its own, because it also appeared during earlier successful starts. Check the dev service environment separately.
- Production: not inspected or deployed.
