---
created_at: 2026-12-14T18:26:31Z
updated_at: 2026-12-18T18:52:21Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Drafting a session

Choose the next free YYYYMMDD_session_##.md. Draft the filename and four frontmatter fields. The Mac agent confirms UTC timestamps, authorship, machine and filename before saving. Nick relays the draft. Use this body skeleton.
```markdown
# Session topic

## Summary
- What we learned.

## Operator Intent
- What Nick wants and why.

## Next Steps
### 1. Task title
- Target and area.
- [ ] Done when: completion condition.

## Open Questions
### 1. Question title
What evidence would settle this question?
- Suggested answerer and host.

#### Operator Response

#### Agent Answer
```
Agents answer in place with their name and evidence.
- Write each Next Step's completion condition, and any separately trackable sub-action, as a `- [ ] ` checkbox line. Keep step headings numbered.
- To complete one, change `[ ]` to `[x]` in place and add an indented `- Result:` line with evidence or branch.
- Open Questions take no checkboxes; a filled Agent Answer marks them answered.
- By voice, say "open" or "done" instead of reading the brackets.
