---
created_at: 2026-08-10T16:39:01Z
updated_at: 2026-08-10T16:39:01Z
created_by: hermes (gpt-5.6-sol) nws-nn12prod
modified_by: hermes (gpt-5.6-sol) nws-nn12prod
---

# NewsNexus12 database backup memory failure

## Problem

The db-manager backup failed because Node exhausted its 2.2 GiB JavaScript heap. The backup loads every row from one table into memory, converts the full result into another large CSV string, and only then writes the file. Production’s ArticleDuplicateAnalyses table has about 1.3 million rows, so its row objects and CSV conversion exceeded the heap. PostgreSQL was not damaged, but the process aborted before creating a complete ZIP and left an incomplete temporary backup directory.

## Recommended durable fix

Change the backup exporter to process each table in bounded batches rather than loading the whole table at once.

1. Read 5,000–10,000 rows per batch using stable primary-key ordering.
2. Convert one batch at a time and append it to the table’s CSV file.
3. Write the CSV header once and preserve existing filenames and column names so the current restore process remains compatible.
4. Respect file-stream backpressure and log progress by table and row count.
5. Use a consistent database snapshot where practical so inserts or deletions cannot cause skipped or duplicated rows.
6. Remove the temporary directory and partial ZIP after ordinary failures.
7. Add tests for multi-batch output, one header, complete row coverage, stable ordering, restore compatibility, and cleanup.

After implementation, run the db-manager tests and build. Create a fresh production backup, validate it with `unzip -t`, inspect its table entries, and perform the existing dry-run restore validation before removing the failed temporary directory.

Increasing Node’s heap can provide an emergency backup, but it should not be the permanent solution because database growth will eventually reproduce the failure.
