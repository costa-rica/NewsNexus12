---
created_at: 2026-12-14T18:26:31Z
updated_at: 2026-12-21T23:59:00Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# NewsNexus12 voice conversations

Nick uploads the flat Markdown export to a Claude Project and speaks with it on his iPhone. Mac agents maintain code context and sessions. Server agents supply dated observations.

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


## Folder map

```text
NewsNexus12/
├── docs/
│   ├── _CANONICAL_RULES.md            # one appended ## voice-chat-agent section (only outside change)
│   ├── 20261214_voice_chat_agent_prd_v01.md
│   ├── 20261214_voice_chat_agent_prd_v02.md
│   ├── 20261214_voice_chat_agent_prd_v03.md
│   └── 20261214_voice_chat_agent_prd_v04.md
└── voice-chat-agent/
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
    │   └── 20261218_NewsNexus12_State_Assigner_And_AI_Approver_Investigation.md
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


## Refresh the upload

```sh
/Users/nick/Documents/Utilities/.venv/bin/python /Users/nick/Documents/Utilities/flat_export/flat_export.py /Users/nick/Documents/NewsNexus12/voice-chat-agent voice_guide nn12_context reference_docs server_snapshots sessions
```

Upload the generated files and remove superseded copies from the Project.
