---
created_at: 2026-12-21T21:19:58Z
updated_at: 2026-12-21T23:31:58Z
created_by: claude (opus-5.5) nicksmacbookair
modified_by: claude (opus-5.5) nicksmacbookair
---

# Test database safety issues

These were found on December 21, 2026 during the backup heap crash work. All three were fixed the same day on branch `dev_48_test_db_safety_guard`; see **Resolution** under each issue.

## 1. Test setup can drop a real database

- `db-manager/tests/globalSetup.js` and `worker-node/tests/globalSetup.js` drop and recreate whatever database `PG_DATABASE` names.
- If the shell has exported `PG_DATABASE=newsnexus_prod`, running those tests tries to delete the operational database.
- Suggested fix: stop with an error unless the name starts with `newsnexus_test_`.
- **Resolution:** both `globalSetup.js` files now throw before `dropdb` unless `PG_DATABASE` starts with `newsnexus_test_`. Checked with a non-test name (refused in both packages); db-manager 265 and worker-node 194 tests pass.

## 2. The deployment guide has a misleading API test command

- `docs/20260524_NN12PROD_DEPLOYMENT_HERMES_INSTRUCTIONS.md`, near line 188, sets `PG_DATABASE=newsnexus_test_api_prod_deploy`.
- The API test setup ignores that value. It always drops and recreates `newsnexus_test_api`.
- Suggested fix: correct the guide and keep the fixed name in the API setup, because it cannot target a real database.
- **Resolution:** the override was removed from the guide's API command, and a note now explains which database each test command targets.

## 3. newsnexus_app cannot read the API test tables

- The role has no read access to the 32 tables in `newsnexus_test_api`. The same is true of `newsnexus_test_db_manager`.
- This is harmless. The tests connect as `newsnexus_boot`, and each run recreates the database, which removes any grants.
- Suggested fix: explain this in `docs/db-models/POSTGRES_SETUP_LOCAL.md`. Do not add grants.
- **Resolution:** explained under "Per-package test databases" in that guide. No grants were added.

`newsnexus_boot` stays the owner of the test databases.
