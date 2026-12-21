import archiver from "archiver";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Parser } from "json2csv";
import { Op, Transaction } from "sequelize";
import * as db from "@newsnexus/db-models";
import { logger } from "../config/logger";

type ModelRegistry = Record<string, { findAll: Function }>;

export const BACKUP_MANIFEST_VERSION = 1;
// Rows read, converted, and written at a time. This bounds memory use, so a
// table's size no longer decides whether its export fits in the heap.
export const BACKUP_BATCH_SIZE = 5000;

const RESERVATION_ATTEMPTS = 5;
// Backup names resolve to a tenth of a second, so wait longer than that.
const RESERVATION_RETRY_MS = 110;

export interface BackupManifestEntry {
  modelName: string;
  csvFilename: string | null;
  rowCount: number;
  byteSize: number | null;
  sha256: string | null;
}

export interface BackupManifest {
  version: number;
  createdAt: string;
  models: BackupManifestEntry[];
}

export interface DatabaseBackupOptions {
  suffix?: string;
  batchSize?: number;
}

export interface DatabaseBackupResult {
  backupPath: string;
  byteSize: number;
  sha256: string;
  manifestVersion: number;
}

function getModelRegistry(): ModelRegistry {
  const registry: ModelRegistry = {};
  // Excluded models (e.g. ArticleEmbedding) are regenerated after import, not backed up.
  const excludedModels = new Set<string>(db.BACKUP_EXCLUDED_MODELS ?? []);

  for (const [name, value] of Object.entries(db)) {
    if (excludedModels.has(name)) {
      continue;
    }
    if (value && typeof (value as { findAll?: Function }).findAll === "function") {
      registry[name] = value as { findAll: Function };
    }
  }

  return registry;
}

function getTimestamp(): string {
  return new Date().toISOString().replace(/[-T:.Z]/g, "").slice(0, 15);
}

async function sha256File(filePath: string): Promise<string> {
  const hash = crypto.createHash("sha256");
  const input = fs.createReadStream(filePath);

  return new Promise((resolve, reject) => {
    input.on("data", (chunk) => hash.update(chunk));
    input.on("error", reject);
    input.on("end", () => resolve(hash.digest("hex")));
  });
}

export function formatDatabaseBackupResult(result: DatabaseBackupResult): string {
  return JSON.stringify({ event: "database_backup_created", ...result });
}

interface BackupPaths {
  backupDir: string;
  zipFilePath: string;
}

function isFileExistsError(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === "EEXIST";
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

// Creates a directory that belongs to this run alone. The API and the weekly
// flow can back up at the same moment, and must never share files.
async function reserveBackupPaths(
  backupRoot: string,
  suffix: string,
): Promise<BackupPaths> {
  await fs.promises.mkdir(backupRoot, { recursive: true });

  for (let attempt = 1; attempt <= RESERVATION_ATTEMPTS; attempt += 1) {
    if (attempt > 1) {
      await new Promise((resolve) => setTimeout(resolve, RESERVATION_RETRY_MS));
    }

    const backupName = `db_backup_${getTimestamp()}${suffix}`;
    const backupDir = path.join(backupRoot, backupName);
    const zipFilePath = path.join(backupRoot, `${backupName}.zip`);

    try {
      await fs.promises.mkdir(backupDir);
    } catch (error) {
      if (isFileExistsError(error)) {
        continue;
      }
      throw error;
    }

    if (await pathExists(zipFilePath)) {
      await fs.promises.rmdir(backupDir);
      continue;
    }

    return { backupDir, zipFilePath };
  }

  throw new Error(
    `Could not reserve a unique backup name in ${backupRoot} after ${RESERVATION_ATTEMPTS} attempts`,
  );
}

function getLastId(
  tableName: string,
  records: Record<string, unknown>[],
  previousId: number | null,
): number {
  const lastId = Number(records[records.length - 1].id ?? Number.NaN);
  if (!Number.isSafeInteger(lastId) || (previousId !== null && lastId <= previousId)) {
    throw new Error(
      `Backup of ${tableName} stopped: expected an increasing integer id after ${previousId ?? "the start"}`,
    );
  }
  return lastId;
}

async function exportTable(
  tableName: string,
  model: { findAll: Function },
  backupDir: string,
  batchSize: number,
  transaction: Transaction,
): Promise<BackupManifestEntry> {
  const startedAt = Date.now();
  logger.info(`Backup table started: ${tableName}`);

  const csvFilename = `${tableName}.csv`;
  const hash = crypto.createHash("sha256");
  let file: fs.promises.FileHandle | undefined;
  let fields: string[] = [];
  let lastId: number | null = null;
  let rowCount = 0;
  let byteSize = 0;

  try {
    while (true) {
      const records: Record<string, unknown>[] = await model.findAll({
        raw: true,
        ...(lastId === null ? {} : { where: { id: { [Op.gt]: lastId } } }),
        order: [["id", "ASC"]],
        limit: batchSize,
        transaction,
      });
      if (!records || records.length === 0) {
        break;
      }

      const isFirstBatch = file === undefined;
      if (file === undefined) {
        fields = Object.keys(records[0]);
        file = await fs.promises.open(path.join(backupDir, csvFilename), "wx");
      }
      lastId = getLastId(tableName, records, lastId);

      const csv = new Parser({ fields, header: isFirstBatch }).parse(records);
      const buffer = Buffer.from(isFirstBatch ? csv : `\n${csv}`, "utf8");
      await file.appendFile(buffer);
      hash.update(buffer);
      rowCount += records.length;
      byteSize += buffer.byteLength;

      if (records.length < batchSize) {
        break;
      }
    }
  } finally {
    await file?.close();
  }

  const heapUsedMb = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
  logger.info(
    `Backup table finished: ${tableName} rows=${rowCount} bytes=${byteSize} elapsedMs=${Date.now() - startedAt} heapUsedMb=${heapUsedMb}`,
  );

  return rowCount === 0
    ? { modelName: tableName, csvFilename: null, rowCount: 0, byteSize: null, sha256: null }
    : { modelName: tableName, csvFilename, rowCount, byteSize, sha256: hash.digest("hex") };
}

// Reads every table from one snapshot, so rows written during the backup cannot
// leave the tables out of step with each other.
async function exportTables(
  backupDir: string,
  batchSize: number,
): Promise<BackupManifestEntry[]> {
  const registry = getModelRegistry();

  return db.sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
    async (transaction: Transaction) => {
      // Sequelize's readOnly option does not make a Postgres transaction read-only.
      await db.sequelize.query("SET TRANSACTION READ ONLY", { transaction });

      const entries: BackupManifestEntry[] = [];
      for (const [tableName, model] of Object.entries(registry)) {
        entries.push(
          await exportTable(tableName, model, backupDir, batchSize, transaction),
        );
      }
      return entries;
    },
  );
}

async function writeZip(
  backupDir: string,
  zipFilePath: string,
  onOpen: () => void,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(zipFilePath, { flags: "wx" });
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("open", onOpen);
    output.on("close", () => resolve());
    output.on("error", reject);
    archive.on("error", reject);
    // A warning means a file could not be read, so the ZIP would be incomplete.
    archive.on("warning", reject);

    archive.pipe(output);
    archive.directory(backupDir, false);
    archive.finalize().catch(reject);
  });
}

export async function createDatabaseBackupZipFile({
  suffix = "",
  batchSize = BACKUP_BATCH_SIZE,
}: DatabaseBackupOptions = {}): Promise<DatabaseBackupResult> {
  if (!Number.isSafeInteger(batchSize) || batchSize <= 0) {
    throw new Error(`Backup batchSize must be a positive integer: ${batchSize}`);
  }

  const backupRoot = process.env.PATH_DB_BACKUPS;

  if (!backupRoot) {
    throw new Error("PATH_DB_BACKUPS is required to create backups");
  }

  const startedAt = Date.now();
  const { backupDir, zipFilePath } = await reserveBackupPaths(
    path.resolve(backupRoot),
    suffix,
  );
  let ownsZip = false;

  try {
    logger.info(`Backup directory: ${backupDir}`);

    const manifest: BackupManifest = {
      version: BACKUP_MANIFEST_VERSION,
      createdAt: new Date().toISOString(),
      models: await exportTables(backupDir, batchSize),
    };
    const exportMs = Date.now() - startedAt;
    const totalRows = manifest.models.reduce((sum, entry) => sum + entry.rowCount, 0);

    if (totalRows === 0) {
      throw new Error("No data found in any tables. Backup skipped.");
    }

    await fs.promises.writeFile(
      path.join(backupDir, "manifest.json"),
      JSON.stringify(manifest, null, 2),
      "utf8",
    );

    const zipStartedAt = Date.now();
    await writeZip(backupDir, zipFilePath, () => {
      ownsZip = true;
    });
    const zipMs = Date.now() - zipStartedAt;

    await fs.promises.rm(backupDir, { recursive: true, force: true });
    const archiveStats = await fs.promises.stat(zipFilePath);
    if (!archiveStats.isFile() || archiveStats.size <= 0) {
      throw new Error("Database backup archive is not a non-empty regular file");
    }

    const result: DatabaseBackupResult = {
      backupPath: zipFilePath,
      byteSize: archiveStats.size,
      sha256: await sha256File(zipFilePath),
      manifestVersion: BACKUP_MANIFEST_VERSION,
    };
    logger.info(`Backup created: ${zipFilePath}`);
    logger.info(
      `Backup timing: totalMs=${Date.now() - startedAt} exportMs=${exportMs} zipMs=${zipMs} rows=${totalRows} zipBytes=${archiveStats.size} batchSize=${batchSize}`,
    );
    return result;
  } catch (error) {
    await fs.promises.rm(backupDir, { recursive: true, force: true });
    if (ownsZip) {
      await fs.promises.rm(zipFilePath, { force: true });
    }
    logger.error("Error creating database backup", {
      error,
      elapsedMs: Date.now() - startedAt,
    });
    throw error;
  }
}
