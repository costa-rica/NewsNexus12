import { createDatabaseBackupZipFile as createDbManagerBackup } from "@newsnexus/db-manager";

// Covers this API process only. A weekly flow backup can still run at the same
// time, and db-manager keeps the two sets of files apart.
let backupRunning = false;

async function createDatabaseBackupZipFile(suffix = ""): Promise<string> {
  if (backupRunning) {
    throw Object.assign(new Error("A database backup is already running."), {
      code: "BACKUP_IN_PROGRESS",
    });
  }

  backupRunning = true;
  try {
    const { backupPath } = await createDbManagerBackup({ suffix });
    return backupPath;
  } finally {
    backupRunning = false;
  }
}

export { createDatabaseBackupZipFile };
