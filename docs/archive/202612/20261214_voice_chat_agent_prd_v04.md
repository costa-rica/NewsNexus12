---
created_at: 2026-12-14T18:17:36Z
updated_at: 2026-12-14T18:33:23Z
created_by: claude (opus-5.5) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# VoiceChatAgent PRD

## Abstract

VoiceChatAgent is a new root-level folder in NewsNexus12. It lets Nick talk with a Claude voice agent on his iPhone about the codebase and the servers it runs on.

Coding agents on the Mac and the Ubuntu servers write short technical context files into the folder. flat_export turns them into a flat set of files, which Nick uploads to a Claude chat Project. This is the same pattern CoachAgent uses.

Nick can also drop in PRDs, incident reports, and other documents written by coding agents. They are exported as they are, with no structure required, so the voice agent has their details too.

After a conversation, the voice agent drafts a session file. It holds the next steps for coding agents and the open questions the voice agent could not answer. Coding agents answer those questions in the session file and fold lasting facts back into the context.

Everything in the folder can be thrown away. A wrong or missing file is fixed or rebuilt, not guarded.

## Changes from v03

- Scope now states plainly that this feature makes no code, configuration, or architecture changes. See 3.
- The canon change is one self-contained section that can be added or removed without reading the rest of the file. See 6.1.

Carried over from v03:

- Reference docs are read by type, and the code is the authority on current behavior.
- The nn12prod branch-switching gap is accepted.
- nn12dev is the default server.
- Nick manages the Claude Project.
- The folder lives on dev_44 until it is merged.

## 1. Background

- NewsNexus12 has six packages: api, portal, worker-node, worker-python, db-models, and db-manager. There is also `ops/`, which holds weekly-flow-02 and the systemd units.
- It runs on the Ubuntu servers nn12prod and nn12dev, under `limited_user`. Each server runs four services: api, worker-node, worker-python, and portal.
- Hermes and Codex run on the servers. Claude Code and Codex run on the Mac.
- CoachAgent and UtilityJobSearchAndApplications02 already use flat_export with a Claude Project.
- Putting the folder inside NewsNexus12 means no new repo. Server agents already have a clone. The context sits next to the code it describes, and coding agents can read session files in the repo they will change.

## 2. Goals

1. Nick can have an informed voice conversation about NewsNexus12's architecture, flows, deployment, and operations.
2. Conversations end in session files that coding agents can act on without needing the chat.
3. Questions the voice agent could not answer get answered by an agent with access to the code or the server.
4. The context improves with each round.

## 3. Scope

This feature does only two things:

1. It creates `VoiceChatAgent/` and its files. They are Markdown, plus one `.gitignore`.
2. It adds one `## VoiceChatAgent` section to `docs/_CANONICAL_RULES.md`.

Nothing else changes: no application code, configuration, package manifests, root `.gitignore`, root AGENTS.md, systemd units, or architecture.

- Server agents read their host's state to write snapshots. They change nothing on it.
- Phases 3 to 5 produce only Markdown inside `VoiceChatAgent/`.
- Work that sessions ask for in the app's code follows the normal NewsNexus12 rules: AGENTS.md, branches, and plan-and-vet when it fits.

## 4. Actors

| Actor | Where | Role |
| --- | --- | --- |
| Nick | iPhone, Mac, SSH | Talks, decides, relays session files, manages the Claude Project |
| Voice agent | Claude chat Project on iPhone | Explains from the export. Drafts session files |
| Mac agent | Claude Code or Codex on the Mac | Builds the context, saves sessions, answers code questions, runs flat_export |
| Server agent | Hermes or Codex on nn12dev (default) or nn12prod | Writes server snapshots, answers runtime questions |

## 5. The loop

```mermaid
flowchart LR
  A[Mac agent builds nn12_context] --> E[flat_export]
  S[Server agent writes snapshot] --> E
  E --> P[Claude Project]
  P --> V[Voice conversation]
  V --> F[Session file: next steps + open questions]
  F --> M[Mac agent: code tasks and questions]
  F --> R[Server agent: runtime questions]
  M -->|answers, lasting facts| A
  R -->|answers, lasting facts| A
  M -->|code changes merged| A
```

## 6. Requirements

### 6.1 Canon change (docs/_CANONICAL_RULES.md)

Add one self-contained section.

- Append it at the end of the file as `## VoiceChatAgent`.
- Everything the canon says about VoiceChatAgent lives in this section. No other part of the canon refers to it, and the section depends on nothing else in the file.
- Deleting the section removes VoiceChatAgent from the canon completely. Adding it back restores it.
- Its headings are all prefixed with VoiceChatAgent, so they cannot be confused with other sections.

Suggested wording:

```markdown
## VoiceChatAgent

`VoiceChatAgent/` holds context and session files for a Claude voice agent. It is not part of the app.

- Do not read, scan, or use it when building context for other work, unless the operator directs it.
- When the operator points to a session file in it, read that file and follow its tasks.
- Work inside the folder follows `VoiceChatAgent/AGENTS.md`.

### VoiceChatAgent flat_export

- Do not build `VoiceChatAgent/flat_export/` by hand. Use `/Users/nick/Documents/Utilities/flat_export/`. Read its `README.md`.
- Run:
  /Users/nick/Documents/Utilities/.venv/bin/python /Users/nick/Documents/Utilities/flat_export/flat_export.py /Users/nick/Documents/NewsNexus12/VoiceChatAgent voice_guide nn12_context reference_docs server_snapshots sessions
```

- `VoiceChatAgent/flat_export/` is git-ignored, through a `.gitignore` inside the folder.
- `workflows/` is not exported. Only coding agents need it.

### 6.2 VoiceChatAgent/AGENTS.md

- It applies only inside the folder. It adds to the root AGENTS.md and does not replace it.
- It sets three rules for the folder:
  - Context and snapshot files use fixed descriptive names with no date or `_v##`, because they are rebuilt in place.
  - Session files use `YYYYMMDD_session_##.md`.
  - Root frontmatter rules still apply, except in `reference_docs/`, which has no rules at all.
- flat_export adds its "Flattened Agent Context" section to the exported copy, so the voice agent can map paths to flat names.

### 6.3 Voice guide (voice_guide/)

- `_README.md`: start here. It covers the file map, what to read for which topic, and how to spot stale files.
- `conversation_guide.md`: lead with the summary and go deeper when asked. Describe diagrams instead of reading them aloud. Say when the context does not cover something, and add it to the session's open questions instead of guessing.
- `session_guide.md`: how to draft a session file. See 6.7.
- `_README.md` also explains `reference_docs/`. See 6.5.
- `glossary.md`: project terms, such as weekly run, V02, deduper, semantic scorer, state assigner, and continuation.

### 6.4 Technical context (nn12_context/)

1. Built by the Mac agent from the code itself. Existing docs help, but the code is the authority. For example, the canon calls worker-python Flask, but its requirements list FastAPI.
2. Each file opens with a 3 to 5 sentence summary that works when spoken aloud.
3. Use Mermaid for flows, trees for structure, and tables for services, ports, routes, and data tables.
4. Use no source code. Commands, file paths, and function names are fine, so a coding agent can find things.
5. Under the H1, a single line gives the commit hash and the date the file was built.
6. Keep files topic-sized: one package, flow, or environment each.
7. Leave out secrets, `.env` values, tokens, and IP addresses.

### 6.5 Reference docs (reference_docs/)

A drop folder for PRDs, incident reports, plans, and investigations written by coding agents. An example is `docs/20261214_november_26_api_crash_incident_report_v01.md`.

- Nick or an agent copies files in. The originals stay where they are.
- No naming, frontmatter, or structure rules. Code blocks are fine.
- Files are added and removed freely. Remove one when it no longer helps conversations.
- The voice agent reads each file by its type, which the title or content usually makes clear:
  - Proposed: PRDs, plans, and todos. They describe work that may not be built yet. Never present them as current behavior.
  - Historical: incident reports and investigations. They describe what was true at one revision and date.
  - Verified: reports that name the commit or date they checked. Treat them like nn12_context of that age.
- Code-verified nn12_context is the authority on current code behavior. The newest server snapshot is the authority on what a host was doing when it was observed.
- When a reference doc disagrees with them, the voice agent says so, and adds the gap to the session's open questions. Recency settles a conflict only between two observations of the same thing on the same environment.
- When the Mac agent rebuilds nn12_context, it may use reference docs as leads. It confirms them in the code.

### 6.6 Server snapshots (server_snapshots/)

- One file per host. Each refresh overwrites it.
- Contents: OS and runtime versions, the deployed branch and commit, service and timer status, disk use, the latest backup and its age, and a summary of recent errors.
- Written by a server agent using the `workflows/server_snapshot.md` steps.

### 6.7 Session files (sessions/)

The voice agent drafts the whole file in chat, including the filename and frontmatter. Nick relays it to the Mac agent, which saves and commits it.

Sections:

1. Summary: what was discussed, in a few bullets.
2. Operator Intent: what Nick wants and why, so coding agents understand the goal and not only the steps.
3. Next Steps: one numbered `###` per task. Each names the target (Mac, nn12dev, or nn12prod), the area of the code or server, and what done looks like.
4. Open Questions: the AGENTS.md pattern. Each question has a suggested answerer and an `#### Agent Answer` subsection.

Answering:

- Any agent given the session answers the questions it can, in place. It names itself in parentheses and lists the files or commands it used.
- If an answer is a lasting fact, the Mac agent also updates the matching nn12_context file.
- When a task finishes, the agent marks it done under its heading and adds a note, such as a branch, PR, or result.

### 6.8 Workflows (workflows/)

- `build_context.md`: build or refresh nn12_context. Rebuilding everything is fine. Check `git log` since each file's commit line to find what is stale.
- `server_snapshot.md`: the commands to run on a server and what to leave out.
- `process_session.md`: answer open questions, work on next steps, update the context, and run flat_export again.

### 6.9 Server agents

nn12dev and nn12prod have nearly the same setup. Their databases hold different data.

- nn12dev is the default for server questions and the full snapshot. It stands in for nn12prod.
- nn12prod is used only for facts specific to production, such as data volume, backup age, and recent errors.
- Server agents get session files and workflows by pulling the active `dev_` branch.
- To send work back, a server agent commits on that branch and pushes. The Mac merges it.
- On nn12prod, Hermes checks out the branch, commits, pushes, and then returns to `main`. VoiceChatAgent holds only Markdown, so this does not need a rebuild or a service restart.
- If a build on nn12prod is ever needed, do it over a weekend, when the team is not using the app.
- Accepted gap: services and the weekly-flow timer run from the same checkout. While it is on another branch, anything that starts fresh loads that branch's code. Once later `dev_` branches hold app code, this matters. Nick judged the window narrow and accepts it. No separate worktree for now.

### 6.10 Claude chat Project

- Nick creates and manages the Claude chat Project himself. He will probably delete the old NewsNexus Project and replace it with a new one.
- After each flat_export, Nick uploads the files in `VoiceChatAgent/flat_export/` to the Project and removes files that are no longer there.

### 6.11 Branching

- VoiceChatAgent is built on `dev_44_voice_chat_agent_01` until that branch is merged to `main`.
- After the merge, changes to VoiceChatAgent go into whichever `dev_` branch is active and follow the root AGENTS.md git guidance. They do not get a separate branching process.
- `VoiceChatAgent/flat_export/` is listed in `VoiceChatAgent/.gitignore` and is never committed.

## 7. Folder structure

```text
NewsNexus12/
├── docs/
│   ├── _CANONICAL_RULES.md            # one appended ## VoiceChatAgent section (only outside change)
│   ├── 20261214_voice_chat_agent_prd_v01.md
│   ├── 20261214_voice_chat_agent_prd_v02.md
│   ├── 20261214_voice_chat_agent_prd_v03.md
│   └── 20261214_voice_chat_agent_prd_v04.md
└── VoiceChatAgent/
    ├── AGENTS.md                      # folder rules; exported with flat-name map
    ├── README.md                      # what this is, the loop, export command
    ├── .gitignore                     # flat_export/
    ├── voice_guide/
    │   ├── _README.md                 # start here: file map, read order
    │   ├── conversation_guide.md      # explaining tech by voice
    │   ├── session_guide.md           # drafting session files
    │   └── glossary.md
    ├── nn12_context/
    │   ├── _INDEX.md                  # topic map, commit per file
    │   ├── system_overview.md         # one-page picture, context diagram
    │   ├── repo_tree.md               # annotated monorepo tree
    │   ├── packages/
    │   │   ├── api.md
    │   │   ├── portal.md
    │   │   ├── worker_node.md
    │   │   ├── worker_python.md
    │   │   ├── db_models.md
    │   │   ├── db_manager.md
    │   │   └── ops.md
    │   ├── data/
    │   │   ├── database_schema.md     # key tables, ER diagram
    │   │   └── data_lifecycle.md      # ingest, score, approve, delete
    │   ├── flows/
    │   │   ├── weekly_flow_02.md
    │   │   ├── article_ingestion.md
    │   │   ├── ai_approver_v02.md
    │   │   ├── deduper.md
    │   │   └── portal_to_api.md       # request path, auth
    │   ├── deployment/
    │   │   ├── environments.md        # mac, nn12dev, nn12prod
    │   │   ├── services_and_ports.md
    │   │   ├── deploy_process.md
    │   │   ├── backups_and_recovery.md
    │   │   └── server_agents.md       # Hermes, Codex
    │   └── operations/
    │       ├── incidents.md           # summaries, e.g. Nov 26 API crash
    │       └── known_issues.md
    ├── reference_docs/                # drop folder: PRDs, reports, as-is
    │   ├── 20261214_november_26_api_crash_incident_report_v01.md
    │   └── 20260810_NewsNexus12_database_backup_memory_fix.md
    ├── server_snapshots/
    │   ├── nn12prod.md
    │   └── nn12dev.md
    ├── sessions/
    │   └── YYYYMMDD_session_##.md
    ├── workflows/                     # not exported
    │   ├── build_context.md
    │   ├── server_snapshot.md
    │   └── process_session.md
    └── flat_export/                   # generated, git-ignored
```

The export flattens nested paths. For example, `nn12_context/flows/weekly_flow_02.md` becomes `nn12_context_flows_weekly_flow_02.md`.

## 8. Phases

| Phase | Output | Who |
| --- | --- | --- |
| 1. Scaffold | Canon section, folder, AGENTS.md, README, voice_guide, workflows, first reference docs | Mac agent |
| 2. Context | All of nn12_context | Mac agent |
| 3. Snapshots | Full nn12dev.md from nn12dev. Push dev_44 to nn12prod so Hermes can review the feature and write nn12prod.md with production-only facts | Server agents |
| 4. First run | Export, set up the new Claude Project, upload, a test conversation, the first session file | Nick |
| 5. First loop | Answer that session's questions, update the context, re-export. Code tasks from the session are separate work on their own branch | Agents |

## 9. Done when

1. The voice agent explains weekly-flow-02, AI Approver V02, and the deploy process correctly, by voice.
2. One session file goes through the whole loop: questions answered, context updated, re-exported.
3. Other work in NewsNexus12 is not affected by the folder.

## Addendum: folder rename (2026-12-14)

- The root folder `VoiceChatAgent/` is renamed to `voice-chat-agent/`, to match the kebab-case names of other root folders such as `db-manager/` and `worker-node/`.
- Read every `VoiceChatAgent/` path in this PRD as `voice-chat-agent/`. The canon section heading is now `## voice-chat-agent`.
- The rename happened before the branch was first pushed, so no server checkout had the old name.
- Unchanged: the branch `dev_44_voice_chat_agent_01`, the `docs/20261214_voice_chat_agent_*` filenames, and the flat_export output filenames.
- Earlier PRD versions, todo v01, and the assessments keep the old name as history.
