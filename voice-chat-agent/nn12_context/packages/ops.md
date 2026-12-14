---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:50:05Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Operations coordinator

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The weekly timer launches a oneshot service using the ops workspace. A shell guard acquires an exclusive file lock before starting the compiled coordinator. An overlapping launch exits with status 75, which the unit accepts.

- The repository timer specifies Friday at 5 AM Los Angeles time and enables persistent scheduling.
- Look up live enablement and the next trigger in a host snapshot.
- nn12dev, observed 2026-12-14 UTC: the weekly-flow-02 service is installed but inactive, and its timer is not installed. The weekly flow is not scheduled on nn12dev.
- nn12prod enablement has not been observed.

Sources: `ops/scripts/runWeeklyFlow02.sh`, `ops/systemd/newsnexus-weekly-flow-02.timer`, `ops/systemd/newsnexus-weekly-flow-02.service`, `voice-chat-agent/server_snapshots/nn12dev.md`.
