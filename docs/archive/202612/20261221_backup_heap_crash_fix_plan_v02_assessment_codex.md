---
created_at: 2026-12-21T21:01:39Z
updated_at: 2026-12-21T21:01:39Z
created_by: codex (gpt-6) nicksmacbookair
modified_by: codex (gpt-6) nicksmacbookair
---

# Backup heap crash fix plan v02 assessment

Revise [the plan](20261221_backup_heap_crash_fix_plan_v02.md) before the todo phase. The shared exporter and snapshot approach are feasible. Two issues affect backup integrity and restore verification.

## 1. Concurrent exports can mix CSV batches

- Approach sections 1 and 4 allow the API and weekly flow to run concurrently. If they share `PATH_DB_BACKUPS` and start in the same 100 ms interval, both ordinary backups get the same directory and ZIP path.
- [The exporter](../db-manager/src/modules/backup.ts#L52) keeps only the first fractional second digit. [Recursive directory creation](../db-manager/src/modules/backup.ts#L83) lets both runs proceed. Appending batches can mix snapshots or duplicate headers. [Failure cleanup](../db-manager/src/modules/backup.ts#L161) can delete the other run’s files.
- Reserve each run’s paths exclusively. On collision, retry with a fresh timestamp or fail before writing. Clean up only files owned by that run. Preserve the pre-delete suffix.
- Test two independent exports with the same timestamp and root. Verify that a collision or failure leaves the successful ZIP intact and every CSV consistent with its manifest.

## 2. Dry-run totals cannot verify restored tables

- Validation step 4 calls for comparing restored row counts with the manifest. [The validator](../db-manager/src/modules/dryRunValidator.ts#L202) reports aggregate totals, determines success from the child exit status and [drops the scratch database](../db-manager/src/modules/dryRunValidator.ts#L225).
- [The importer](../db-manager/src/modules/zipImport.ts#L462) uses `ignoreDuplicates: true` and adds the batch length to its counter. An ignored duplicate can leave the reported total equal to the manifest even when a row is missing.
- Query each included table with `COUNT(*)` before scratch cleanup, or perform a separate restore into a disposable database for this check. Compare by model, including empty tables. Investigate any mismatch before rollout.
- Test with two rows sharing a primary key in an otherwise valid CSV. Verification should flag the short table even if the import exits successfully.
