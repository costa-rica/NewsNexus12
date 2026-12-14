---
created_at: 2026-12-14T18:26:31Z
updated_at: 2026-12-14T18:26:31Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# VoiceChatAgent folder rules

Apply these rules only when the operator directs work inside this folder. Follow the repository AGENTS.md and its canonical rules.
- Rebuild context and host snapshots under their fixed descriptive filenames. Preserve creation metadata on refresh.
- Save sessions as YYYYMMDD_session_##.md using the next free number for the day.
- Apply root frontmatter rules to authored Markdown. Keep reference_docs copies as supplied.
- Use the workflows for context, snapshots and sessions. Keep credentials, address literals and private configuration values out of authored files.
