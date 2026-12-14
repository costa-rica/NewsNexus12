---
created_at: 2026-12-14T18:42:58Z
updated_at: 2026-12-14T18:42:58Z
created_by: hermes (gpt-6.1-sol) nws-nn12dev
modified_by: hermes (gpt-6.1-sol) nws-nn12dev
---

# nn12dev server snapshot

Observed 2026-12-14, 18:40:57–18:42:58 UTC · Host `nws-nn12dev` · Environment `nn12dev`

The four NewsNexus12 runtime services were active on nn12dev, with listening ports matching their startup journal entries. The weekly-flow-02 service was installed but inactive, and its timer was not installed. The newest ZIP in the configured db-manager backup directory was about 34.84 days old and passed a read-only ZIP integrity check. No error-priority journal entries were visible since yesterday, but this is not a complete application-health or recovery assessment.

## Scope and revision

| Item | Observation |
| --- | --- |
| Service checkout | `/home/limited_user/applications/NewsNexus12` |
| Runtime service account | `limited_user` for all four services and weekly-flow-02 |
| Snapshot operator | `nick`, using Hermes |
| Checkout branch before branch operations | `dev_44_voice_chat_agent_01` |
| Checkout commit before branch operations | `74c27d68b7875bc19b91468f5c27128942f61eff` |
| Checkout commit date | `2026-12-14T10:35:18-08:00` |
| Remote synchronization | Fetch succeeded; local and remote branch tips matched, with zero commits ahead or behind |
| Branch checkout | Requested branch was already active; checkout confirmed it without changing revision |
| Phase baseline | `git status --short` was empty |

- The revision above identifies the service checkout on disk, not a proven revision of the already-running processes or built artifacts.
- All four services started before this snapshot. No build, installation, HTTP probe, job trigger, database query, service control, timer change, or host configuration change was performed.
- Only this snapshot is authored. The TODO remains unchanged under the operator's one-file restriction. No production host was accessed.

## OS, runtimes, and disk

| Item | Observation |
| --- | --- |
| OS | Ubuntu 24.04.5 LTS |
| Kernel | Linux 6.8.0-151-generic |
| Shell Node.js | v24.22.3 |
| Shell npm | 11.19.1 |
| Configured worker-python interpreter | `/home/limited_user/environments/news_nexus_12/bin/python` |
| Configured interpreter version | Python 3.12.3 |
| Root filesystem | 188G total; 59G used; 120G available; 33% used |

- Runtime service working directories are the checkout's `api/`, `portal/`, `worker-node/`, and `worker-python/` directories.
- API and worker-node units configure `/usr/bin/node`; portal configures `/usr/bin/npm`; worker-python configures the interpreter listed above.
- Node.js and npm versions are shell observations. Access to live process executable links was denied, so their exact running interpreter versions were not established.
- Disk figures are rounded `df` output. Available space was observed, not reserved or tested under workload.

## Services and listening ports

The unit files for the four runtime services are under `/etc/systemd/system/`. All four were active/running but disabled for boot enablement. Active state and enablement are separate facts.

| Unit | Active / substate | Enablement | Observed TCP port | Process start, UTC on 2026-12-14 |
| --- | --- | --- | --- | --- |
| `newsnexus12-api.service` | active / running | disabled | 8001 | 16:59:28 |
| `newsnexus12-portal.service` | active / running | disabled | 8002 | 16:59:31 |
| `newsnexus12-worker-node.service` | active / running | disabled | 8003 | 16:59:36 |
| `newsnexus12-worker-python.service` | active / running | disabled | 8004 | 16:59:33 |
| `newsnexus12-db-manager.service` | inactive / dead | disabled | not assessed; maintenance CLI | not assessed |
| `newsnexus-weekly-flow-02.service` | inactive / dead | disabled | not applicable; oneshot coordinator | no start timestamp reported |

- Socket inspection showed TCP listeners on 8001–8004. Each runtime service's recent startup journal also mentioned its corresponding port. No listener addresses or raw journal lines are retained here.
- Active units and open ports do not prove authenticated requests, worker jobs, or database operations succeed. None were triggered.
- Separately, the sibling LiteV02 portal and worker-node services were active/running and enabled. They are not NewsNexus12's four runtime services and were not assessed further.
- Installed ancillary units include the weekly alert publisher, a dev weekly-flow drill, and the worker-node orchestrator test. They were not run.

## Timers

| Timer | Installed / enablement | Active / substate | Schedule and next trigger |
| --- | --- | --- | --- |
| `newsnexus-weekly-flow-02.timer` | not found | inactive / dead | no live schedule or next trigger |
| `newsnexus12-db-manager.timer` | installed / enabled | inactive / dead | daily 23:00 calendar expression; persistent; no next or last trigger reported |
| `newsnexus12-weekly-article-flow-nws-nn12dev-drill.timer` | installed / disabled | not established | no entry in the loaded timer listing; next trigger not established |

- `systemctl list-timers --all` showed ordinary OS maintenance timers with upcoming triggers, including sysstat, package updates, log rotation, filesystem maintenance, and daily database-package backup housekeeping.
- The OS `dpkg-db-backup.timer` is not evidence of a NewsNexus application database backup.
- No weekly-flow-02 trigger was present in the live timer list. The repository's Friday 05:00 America/Los_Angeles schedule is a source definition, not an active nn12dev schedule at this observation.

## Latest local database backup

The configured db-manager backup directory was inspected locally without publishing its configuration value. It contained nine ZIP archives. The newest archive by filesystem modification time was checked without extracting or importing it.

| Item | Observation |
| --- | --- |
| Archive | `db_backup_202611092238021.zip` |
| Modification time, UTC | `2026-11-09T22:38:40.176810Z` |
| Size from filesystem stat | 93,629,534 bytes |
| Age at observation | approximately 34.84 days |
| ZIP contents metadata | 28 entries, including 27 CSV entries |
| Read-only integrity check | all ZIP members passed `zipfile.ZipFile.testzip()` CRC verification |

- This is the newest readable, structurally complete archive found in that configured directory, not proof that it covers every current table or can restore the current application successfully.
- No restore, backup creation, database connection, or off-host backup inspection was performed. Archives elsewhere and production backup freshness are unknown.

## Recent errors

Window: `journalctl --since yesterday`, starting 2026-12-13 at midnight in the journal's local-time interpretation, through collection on 2026-12-14 around 18:42 UTC.

- Host-wide `journalctl -p err --since yesterday` returned zero visible entries and exited successfully. Journal access was present: the operator belongs to `adm`, persistent journal files were readable, and a general journal query returned an entry.
- Separate all-priority queries returned 4 API entries, 17 portal entries, 6 worker-node entries, and 5 worker-python entries. These were startup-period entries around 16:59–17:00 UTC.
- Those entries contained no matched error/fatal/traceback/unhandled-exception, warning, database-failure, or out-of-memory text markers. This bounded text check is not an exhaustive semantic log audit.
- The weekly-flow-02 service had no visible entries in the same window.
- Application file logs, older journal windows, database logs, and remote proxy logs were not audited. Absence of visible journal errors is not a claim of end-to-end health.

## Evidence and verification

Read-only evidence sources:

- `date -u`, `hostname`, `git status --short`, `git branch --show-current`, `git rev-parse HEAD`, commit date, and local/remote revision comparison.
- OS release metadata, `uname -sr`, runtime version commands, and `df -h` without address-bearing filesystem source names.
- `systemctl list-units`, `list-unit-files`, `list-timers --all`, and selected `systemctl show` properties.
- Listening socket inspection reduced to port numbers; journal queries reduced to counts, classifications, and startup-port evidence.
- Local backup-directory inspection, filesystem stat, ZIP directory metadata, and read-only CRC verification. Configuration values and archive contents are not reproduced.

No tests or builds are appropriate for this Markdown-only task. Git fetch, confirming the already-active branch, and the requested one-file commit/push are the only repository-management operations; they are not runtime deployment actions.

## Gaps

1. `nn12_context/deployment/services_and_ports.md` lists portal 3001, worker-node 3002, and worker-python 5000 as source defaults/examples. nn12dev instead had startup evidence and listeners on 8002, 8003, and 8004 respectively. This is a deployment difference, not a contradiction of that file's explicit default-only qualification. Do not read those examples as live ports.
2. `nn12_context/packages/ops.md` describes a repository weekly timer. On nn12dev the matching service was installed but inactive, while `newsnexus-weekly-flow-02.timer` was not found. The file already asks for live verification; its source schedule must not be presented as an enabled nn12dev schedule.
3. `nn12_context/deployment/environments.md` leaves the nn12dev checkout and service account unverified. This snapshot confirms the checkout path and `limited_user` runtime account. No further direct factual contradiction was established in the deployment context files reviewed.
4. Checkout revision does not identify the code loaded by existing processes. Build-to-source correspondence and the exact running Node.js/Python interpreter binaries remain unverified; process executable-link access was denied.
5. The newest inspected local backup was over a month old. ZIP CRC success does not establish schema completeness, restore success, or off-host backup availability.
6. The db-manager timer was enabled but inactive, with no next trigger. No reason for that state was established, and no change was made.
7. Recent-error findings cover visible journals only. Application file logs and end-to-end behavior remain outside this snapshot's verification.
8. Production-only data volume, backup freshness, errors, and runtime parity remain unknown here. No nn12prod observation was attempted, and `nn12_context/` was not edited.
