---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Node worker

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The Node worker accepts collection and scoring requests over HTTP. It initializes its queue store and runs startup maintenance before listening. The caller can inspect progress through queue-info.

| Route group | Job |
| --- | --- |
| /request-google-rss | Collect news feed articles |
| /article-content-scraper-02 | Retrieve article content |
| /semantic-scorer | Score article candidates |
| /state-assigner | Assign candidate states |
| /delete-articles | Run article cleanup |

Sources: `worker-node/src/server.ts`, `worker-node/src/app.ts`.
