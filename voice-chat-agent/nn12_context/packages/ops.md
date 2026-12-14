---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Operations coordinator

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The weekly timer launches a oneshot service using the ops workspace. A shell guard acquires an exclusive file lock before starting the compiled coordinator. An overlapping launch exits with status 75, which the unit accepts.

- The repository timer specifies Friday at 5 AM Los Angeles time and enables persistent scheduling.
- Look up live enablement and the next trigger in a host snapshot.

Sources: `ops/scripts/runWeeklyFlow02.sh`, `ops/systemd/newsnexus-weekly-flow-02.timer`, `ops/systemd/newsnexus-weekly-flow-02.service`.
