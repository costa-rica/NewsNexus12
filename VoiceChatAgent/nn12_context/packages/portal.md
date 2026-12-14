---
created_at: 2026-12-14T18:27:56Z
updated_at: 2026-12-14T18:27:56Z
created_by: codex (gpt-6.2-astra) nicksmacbookair
modified_by: codex (gpt-6.2-astra) nicksmacbookair
---

# Portal

Inspected commit `ce01cc67607e` · Built 2026-12-14 UTC

The Next.js dashboard is the editor’s entry point. Dashboard routes share the application layout while full-width routes support account screens. Redux Toolkit holds shared state and redux-persist restores persisted state.

- Find page entry points under portal/src/app and navigation in portal/src/layout/AppSidebar.tsx.
- Requests use the configured public API base URL. Protected requests include the user’s authorization header.

Sources: `portal/src/app`, `portal/src/store/index.ts`, `portal/src/layout/AppSidebar.tsx`.
