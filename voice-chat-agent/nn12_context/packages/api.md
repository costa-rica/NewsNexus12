---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-21T23:59:00Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# API

Inspected commit `29909e39497d` · Built 2026-12-21 UTC

The API starts Express after checking configuration, initializing the database and running startup tasks. It mounts route groups for users, articles, reports and analysis. Some automation routes forward requests to worker services.

- Express handles CORS, request logging, JSON bodies and cookies before routing.
- Protected routes use authenticateToken. For a concrete proxy trace follow the AI Approver preview and start handlers.
- The portal's database backup runs inside the API: `GET /admin-db/create-database-backup` calls db-manager's batched exporter, 5,000 rows at a time. Only one backup runs at once; a second request gets 409. See deployment/backups_and_recovery.md.

Sources: `api/src/routes/adminDb.ts`, `api/src/modules/adminDb.ts`, `api/src/server.ts`, `api/src/app.ts`, `api/src/modules/userAuthentication.ts`, `api/src/routes/automations/ai-approver-v02.ts`.
