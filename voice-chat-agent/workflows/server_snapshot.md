---
created_at: 2026-12-14T18:26:31Z
updated_at: 2026-12-14T18:26:31Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Collect a host snapshot

1. Before switching branches, record UTC time, hostname, deployed branch and commit with date -u, hostname, git branch --show-current and git rev-parse HEAD in the service checkout.
2. On nn12dev collect OS and runtime versions with uname -sr, node --version and the service Python interpreter’s --version. Inspect service names and states with systemctl list-units --type=service and timer schedules with systemctl list-timers --all. Summarize disk use from df -h.
3. Inspect the configured backup directory locally. Use stat on the newest completed archive to record its timestamp, size and age. Summarize recent errors from journalctl -p err --since yesterday. Omit raw logs, addresses, credentials and private configuration.
4. Use nn12prod only for production-specific facts such as volume, backup age or errors. Keep observations host-labelled and mark unavailable facts unknown.
5. Fetch and check out the active development branch, syncing to its latest remote commit before writing. Replace server_snapshots/HOST.md with the observation time, deployed revision, findings and gaps. Commit and push only intended files.
6. On nn12prod return to main and confirm the branch. Nick accepts the interval in which fresh processes may read development files. Snapshot work requires no builds or service changes.
