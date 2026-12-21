---
created_at: 2026-12-14T18:21:05Z
updated_at: 2026-12-21T19:33:15Z
created_by: claude (opus-5.5) nicksmacbookair
modified_by: codex (gpt-6.1-sol) nicksmacbookair
---

# voice-chat-agent Todo

Implements `docs/20261214_voice_chat_agent_prd_v04.md`. That PRD serves as the plan. Read it in full before starting. Section numbers below refer to it.

## Changes from v01

These changes respond to `docs/20261214_voice_chat_agent_todo_v01_assessment_codex.md`.

- The end-of-phase check only undoes the agent's own unintended edits. Existing work in the checkout is recorded first and left alone.
- The canon change also allows the required `updated_at` and `modified_by` frontmatter updates.

## Ground rules

- Branch: `dev_44_voice_chat_agent_01`. Do not create other branches for this work.
- Allowed changes:
  - Anything under `voice-chat-agent/`.
  - One appended `## voice-chat-agent` section in `docs/_CANONICAL_RULES.md`, plus its `updated_at` and `modified_by` frontmatter fields.
  - This feature's own PRD, assessment, and todo files in `docs/`.
- Not allowed: application code, configuration, package files, root `.gitignore`, root AGENTS.md, systemd units, or other docs.
- Leave work that existed before you started alone, tracked or untracked. Examples are the untracked reports already in `docs/`.
- Stage files by path. Never use `git add -A` or `git add .`.
- Before starting any phase, save the output of `git status --short`. This is the phase baseline.
- Frontmatter in new Markdown files follows the root AGENTS.md. Files in `reference_docs/` are exempt.
- Context files are disposable. If one is wrong, rewrite it. Do not spend effort preserving it.

## End-of-phase check

Markdown only, so there is no lint, test, or build step. Instead:

1. Run `git status --short` and compare it with the phase baseline. Only the new or changed entries are this phase's edits.
   - Confirm each of this phase's edits is allowed by the ground rules.
   - If one of your own edits is not allowed, revert that edit only.
   - Never revert, delete, or stage anything that was in the baseline. If your work conflicts with it, stop and report to Nick.
2. Scan `voice-chat-agent/` for secrets: `.env` values, passwords, tokens, API keys, `auth.json` content, and IP addresses. Remove anything found.
3. Confirm every new Markdown file outside `reference_docs/` has the four-key frontmatter.
4. Check off the completed tasks in this file.
5. Stage the phase's files by path and commit, using the root AGENTS.md commit format. Refer to this file and the phase instead of writing a long body. For example: `docs: voice chat agent todo phase 1`.

## Phase 1: Scaffold (Mac agent)

### Canon section (6.1)

- [x] Append the `## voice-chat-agent` section to the end of `docs/_CANONICAL_RULES.md`, using the wording in PRD 6.1, including the `### voice-chat-agent flat_export` subsection.
- [x] Update the canon's frontmatter: set `updated_at` to the current UTC time and `modified_by` to your author value. Leave `created_at` and `created_by` unchanged.
- [x] Check `git diff docs/_CANONICAL_RULES.md`:
  - The body changes are only the lines added at the end.
  - The frontmatter changes are only `updated_at` and `modified_by`.
- [x] Confirm the section stands alone: it refers to nothing elsewhere in the canon, and nothing elsewhere refers to it.

### Folder root

- [x] Create `voice-chat-agent/.gitignore` containing `flat_export/`.
- [x] Create `voice-chat-agent/AGENTS.md` with the rules in PRD 6.2. State at the top that it applies only to work inside this folder that the operator has directed.
- [x] Create `voice-chat-agent/README.md`. Cover what the folder is, the loop diagram from PRD 5, the folder tree from PRD 7, and the flat_export command.
- [x] Create empty folders with a `.gitkeep` file each: `sessions/`, `server_snapshots/`.

### Voice guide (6.3)

- [x] `voice_guide/_README.md`: the file map, which files to read for which topic, how to read commit and date lines to judge staleness, and how `reference_docs/` works (PRD 6.5: proposed, historical, verified; code is the authority).
- [x] `voice_guide/conversation_guide.md`: summary first and deeper on request, describe diagrams instead of reading them, say when the context does not cover something and add it to the session's open questions. On the first voice reply, ask whether Nick has switched to a lower-cost model.
- [x] `voice_guide/session_guide.md`: the session file format and answering rules from PRD 6.7. Include a short example skeleton with all four sections.
- [x] `voice_guide/glossary.md`: start with the terms in PRD 6.3. Add more in Phase 2 as they come up.

### Workflows (6.8)

- [x] `workflows/build_context.md`: how to build or refresh `nn12_context/` following PRD 6.4, including the commit-and-date line and the `git log` staleness check.
- [x] `workflows/server_snapshot.md`: the read-only commands for the snapshot contents in PRD 6.6, what to leave out, and the branch steps in PRD 6.9, including the accepted nn12prod gap.
- [x] `workflows/process_session.md`: answer open questions in place, update `nn12_context/` with lasting facts, mark tasks done, re-run flat_export. Code tasks go to their own branch under normal rules.

### Reference docs (6.5)

- [x] Copy these two files into `voice-chat-agent/reference_docs/` unchanged. The originals stay in place:
  - `docs/20261214_november_26_api_crash_incident_report_v01.md`
  - `docs/20260810_NewsNexus12_database_backup_memory_fix.md`

### Phase 1 check

- [x] Run the end-of-phase check. Also stage this feature's PRD, assessment, and todo files in `docs/` (`20261214_voice_chat_agent_*`). These may already be in the baseline. They are the one exception to the baseline rule.
- [x] Commit.

## Phase 2: Technical context (Mac agent)

Follow `workflows/build_context.md`. Each file needs:

- a 3 to 5 sentence spoken summary first
- a commit-and-date line under the H1
- Mermaid diagrams, trees, and tables, but no source code
- topic-sized scope

Read the code itself. Existing docs are leads, not authority.

### Overview

- [x] `nn12_context/system_overview.md`: one-page picture with a Mermaid context diagram showing the portal, api, workers, PostgreSQL, and external services.
- [x] `nn12_context/repo_tree.md`: an annotated monorepo tree, two or three levels deep. Skip `node_modules`, build output, and virtual environments.

### Packages

- [x] `packages/api.md`: entry point, routers, auth, middleware, and how it calls the workers.
- [x] `packages/portal.md`: route groups, state, and how it calls the api.
- [x] `packages/worker_node.md`: job routes, queue, and owned workflows.
- [x] `packages/worker_python.md`: framework (check `requirements.txt` and the entry point), routes, AI Approver V02, and the deduper.
- [x] `packages/db_models.md`: model layout, associations, and how apps initialize it.
- [x] `packages/db_manager.md`: CLI commands for backup, cleanup, and import.
- [x] `packages/ops.md`: weekly-flow-02 launcher, lock, and systemd units.

### Data

- [x] `data/database_schema.md`: the key tables with a Mermaid ER diagram. Note the V02 tables.
- [x] `data/data_lifecycle.md`: how an article moves from ingest to scoring, state assignment, approval, and deletion.

### Flows

- [x] `flows/weekly_flow_02.md`: the seven phases, run selection, and the continuation rules.
- [x] `flows/article_ingestion.md`: Google News RSS and the content scraper.
- [x] `flows/ai_approver_v02.md`: manual trigger, routes, and its advisory-only nature.
- [x] `flows/deduper.md`: how duplicates are analyzed and cleared.
- [x] `flows/portal_to_api.md`: the request path and authentication, as a sequence diagram.

### Deployment

- [x] `deployment/environments.md`: Mac, nn12dev, nn12prod. Paths, users, and how they differ.
- [x] `deployment/services_and_ports.md`: a table of services, ports, units, and start commands.
- [x] `deployment/deploy_process.md`: a summary of the production deploy steps.
- [x] `deployment/backups_and_recovery.md`: how backups are made, where they go, and how to restore.
- [x] `deployment/server_agents.md`: Hermes and Codex on the servers, their roles, and their limits.

### Operations

- [x] `operations/incidents.md`: short summaries of known incidents, including the November 26 API crash.
- [x] `operations/known_issues.md`: open issues and gaps found while writing Phase 2.

### Index and glossary

- [x] `nn12_context/_INDEX.md`: the topic map, with a table of each file's commit and date.
- [x] Add new terms found in Phase 2 to `voice_guide/glossary.md`.

### Phase 2 check

- [x] Do a test run of flat_export using the command in the canon section. Confirm it finishes without a name collision and that `workflows/` is not in the output. Do not commit `flat_export/`.
- [x] Run the end-of-phase check.
- [x] Commit the technical context and export verification locally.
- [x] Push `dev_44_voice_chat_agent_01` for the server handoff.

## Phase 3: Server snapshots (server agents)

Follow `workflows/server_snapshot.md`. Read only. Change nothing on the host.

### nn12dev

- [x] Fetch and check out `dev_44_voice_chat_agent_01`.
- [x] Write a full `server_snapshots/nn12dev.md`.
- [x] Note any facts that contradict `nn12_context/` in the snapshot's own Gaps list, for the Mac agent.
- [x] Run the end-of-phase check, commit, and push.

### nn12prod

- [x] Hermes synchronizes the production checkout. Completed on `main` under the later operator override recorded in `server_snapshots/nn12prod.md`.
- [x] Hermes reviews `voice-chat-agent/` and writes `server_snapshots/nn12prod.md` with production-only facts: data volume, backup age, and recent errors.
- [x] Commit and publish the production findings on `main`, per the operator override. Commit `e2a8974` is present locally and on the synchronized main history. The snapshot records that no branch switch occurred.

### Mac follow-up

- [x] Pull the branch on the Mac. Fold any contradictions from the snapshots into the matching `nn12_context/` files.
- [x] Run the end-of-phase check and commit.

## Phase 4: First run (Nick)

- [x] The Mac agent runs flat_export.
- [ ] Nick sets up the new Claude chat Project and uploads `voice-chat-agent/flat_export/`.
- [ ] Nick holds a test conversation covering weekly-flow-02, AI Approver V02, and the deploy process.
- [x] The voice agent drafts the first session file. Nick relays it to the Mac agent, which saves it in `sessions/`.
- [ ] Run the end-of-phase check and commit.

## Phase 5: First loop (agents)

- [x] Follow `workflows/process_session.md` on the first session file.
- [ ] Answer each open question in place, on the Mac or nn12dev as suggested.
- [x] Fold lasting facts into `nn12_context/`.
- [x] Re-run flat_export. The local export contains the current session, production snapshot and refreshed context.
- [ ] Nick confirms uploading the latest export to the Claude Project.
- [ ] Code tasks from the session are not part of this todo. Note each one in the session as handed off.
- [ ] Run the end-of-phase check, commit, and push.

## Addendum: folder rename (2026-12-14)

- `VoiceChatAgent/` was renamed to `voice-chat-agent/` before the Phase 2 push. See the addendum in PRD v04.
- Paths in this todo, the canon section, and the folder's own files now use `voice-chat-agent/`.
- Completed items above were done under the old name. No rework is needed.

## Addendum: nn12prod snapshot deferred (2026-12-14)

- Nick deferred the nn12prod snapshot until the Phase 4 test conversation shows a gap that only production can answer.
- Phase 4 can start without it.

## Completion review

- Both host snapshots and their session answers are present. Commits `298b2a3` and `78b735d` fold the observations into context.
- The first session is saved as `sessions/20261214_session_01.md` and committed in `fd067b7`. Its completed read-only reporting covers both hosts.
- The local export matches the current session, production snapshot and environment context.
- Phase 4 still needs confirmation that the Project upload and test conversation covered weekly-flow-02, AI Approver V02 and deployment. The saved session establishes a conversation occurred, but does not establish that coverage.
- Session Open Question 2 awaits Nick’s restore-permission decision. Technical questions 1, 3 and 4 have agent answers. Keep the answer-each-question item open until that operator decision is recorded.
- Application implementation tasks in the session remain open. Record their separate-work handoff to satisfy the todo’s handoff item.
- Final phase checks, checklist commit/publication and confirmation of the latest Project upload remain open. Phase 4’s existing session commit is evidenced, but its complete end-of-phase check is unverified.
