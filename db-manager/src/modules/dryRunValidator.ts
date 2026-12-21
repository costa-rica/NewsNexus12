import AdmZip from "adm-zip";
import { execFileSync, spawnSync } from "child_process";
import path from "path";
import { QueryTypes, Sequelize } from "sequelize";
import * as db from "@newsnexus/db-models";
import {
  BACKUP_MANIFEST_VERSION,
  type BackupManifest,
  type BackupManifestEntry,
} from "./backup";

export type RowCountMismatch = {
  modelName: string;
  expected: number;
  // null when the table could not be counted because no model matches it.
  actual: number | null;
};

export type RowCountCheck = {
  // not_verified: the ZIP has no manifest. not_run: the import failed first.
  status: "passed" | "failed" | "not_verified" | "not_run";
  tablesChecked: number;
  mismatches: RowCountMismatch[];
  error?: string;
};

export type DryRunResult = {
  scratchDb: string;
  totalRecords: number;
  importedTableCount: number;
  skippedFiles: string[];
  warnings: string[];
  errors: string[];
  sanitizedDates: number;
  sanitizedBooleans: number;
  sanitizedIntegers: number;
  sanitizedFloats: number;
  skippedFkRows: number;
  rowCountCheck: RowCountCheck;
  success: boolean;
};

const PG_BIN_SEARCH_PATHS = [
  "/opt/homebrew/opt/postgresql@16/bin",
  "/opt/homebrew/opt/postgresql@15/bin",
  "/usr/lib/postgresql/16/bin",
  "/usr/lib/postgresql/15/bin",
  "/usr/bin",
  "/usr/local/bin",
];

function resolvePgBin(tool: string): string {
  for (const dir of PG_BIN_SEARCH_PATHS) {
    const candidate = path.join(dir, tool);
    try {
      execFileSync("test", ["-x", candidate], { stdio: "ignore" });
      return candidate;
    } catch {
      // not found here, try next
    }
  }
  // Fall back to bare name and let the OS resolve it
  return tool;
}

function pgEnv(): NodeJS.ProcessEnv {
  return {
    PGHOST: process.env.PG_HOST ?? "localhost",
    PGPORT: process.env.PG_PORT ?? "5432",
    PGUSER: process.env.PG_USER ?? "",
    PGPASSWORD: process.env.PG_PASSWORD ?? "",
  };
}

function createScratchDb(dbName: string): void {
  execFileSync(resolvePgBin("createdb"), [dbName], {
    env: { ...process.env, ...pgEnv() },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function dropScratchDb(dbName: string): void {
  execFileSync(resolvePgBin("dropdb"), ["--if-exists", dbName], {
    env: { ...process.env, ...pgEnv() },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function isManifestEntry(value: unknown): value is BackupManifestEntry {
  const entry = value as Partial<BackupManifestEntry> | null;
  return (
    typeof entry?.modelName === "string" &&
    Number.isSafeInteger(entry.rowCount) &&
    (entry.rowCount as number) >= 0
  );
}

// Returns null when the ZIP has no manifest, as in backups made by older versions.
function readManifest(zipFilePath: string): BackupManifest | null {
  const entry = new AdmZip(zipFilePath).getEntry("manifest.json");
  if (!entry) {
    return null;
  }

  const manifest = JSON.parse(entry.getData().toString("utf8")) as BackupManifest | null;
  if (manifest?.version !== BACKUP_MANIFEST_VERSION) {
    throw new Error(`Unsupported backup manifest version: ${String(manifest?.version)}`);
  }
  if (
    !Array.isArray(manifest.models) ||
    manifest.models.length === 0 ||
    !manifest.models.every(isManifestEntry)
  ) {
    throw new Error("Backup manifest has no valid table list");
  }
  return manifest;
}

// The shared sequelize points at the configured (live) database, so counting
// needs its own connection to the scratch database.
function connectToScratchDb(scratchDb: string): Sequelize {
  const useSsl = process.env.PG_SSL?.trim().toLowerCase() === "true";
  return new Sequelize({
    dialect: "postgres",
    host: process.env.PG_HOST,
    port: Number(process.env.PG_PORT ?? "5432"),
    database: scratchDb,
    username: process.env.PG_USER,
    password: process.env.PG_PASSWORD ?? "",
    logging: false,
    dialectOptions: { ssl: useSsl ? { require: true } : undefined },
  });
}

function quoteTable(table: string | { tableName: string; schema?: string }): string {
  const quote = (name: string): string => `"${name.replace(/"/g, '""')}"`;
  if (typeof table === "string") {
    return quote(table);
  }
  return table.schema
    ? `${quote(table.schema)}.${quote(table.tableName)}`
    : quote(table.tableName);
}

// The importer counts ignored duplicate rows as imported, so only the restored
// tables can show whether every row in the backup arrived.
async function checkRowCounts(
  zipFilePath: string,
  scratchDb: string,
): Promise<RowCountCheck> {
  const mismatches: RowCountMismatch[] = [];
  let tablesChecked = 0;
  let connection: Sequelize | undefined;

  try {
    const manifest = readManifest(zipFilePath);
    if (!manifest) {
      return { status: "not_verified", tablesChecked, mismatches };
    }

    db.initModels();
    const models = db as unknown as Record<
      string,
      { getTableName?: () => string | { tableName: string; schema?: string } } | undefined
    >;
    connection = connectToScratchDb(scratchDb);

    for (const { modelName, rowCount: expected } of manifest.models) {
      const model = models[modelName];
      if (typeof model?.getTableName !== "function") {
        mismatches.push({ modelName, expected, actual: null });
        continue;
      }

      const [row] = await connection.query<{ count: string }>(
        `SELECT COUNT(*) AS "count" FROM ${quoteTable(model.getTableName())};`,
        { type: QueryTypes.SELECT },
      );
      const actual = Number(row.count);
      tablesChecked += 1;
      if (actual !== expected) {
        mismatches.push({ modelName, expected, actual });
      }
    }

    return {
      status: mismatches.length === 0 ? "passed" : "failed",
      tablesChecked,
      mismatches,
    };
  } catch (error) {
    return {
      status: "failed",
      tablesChecked,
      mismatches,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    // dropdb fails while a connection to the database is open.
    await connection?.close();
  }
}

const SANITIZED_DATES_RE = /Sanitized (\d+) invalid date/i;
const SANITIZED_BOOLEANS_RE = /Sanitized (\d+) SQLite boolean/i;
const SANITIZED_INTEGERS_RE = /Sanitized (\d+) empty-string integer/i;
const SANITIZED_FLOATS_RE = /Sanitized (\d+) empty-string float/i;
const SKIPPED_FK_RE = /Skipped (\d+) orphaned records in (\S+)/i;
const IMPORTED_RE = /Imported (\d+) records across (\d+) tables/i;
const SKIPPED_FILES_RE = /Skipped files with no matching model: (.+)/i;

function parseOutput(lines: string[]): Partial<DryRunResult> {
  const result: Partial<DryRunResult> = {
    warnings: [],
    errors: [],
    importedTableCount: 0,
    skippedFiles: [],
    sanitizedDates: 0,
    sanitizedBooleans: 0,
    sanitizedIntegers: 0,
    sanitizedFloats: 0,
    skippedFkRows: 0,
    totalRecords: 0,
  };

  for (const line of lines) {
    const isWarn = /\[warn\]/i.test(line);
    const isError = /\[error\]/i.test(line);

    if (isError) {
      result.errors!.push(line.trim());
    } else if (isWarn) {
      result.warnings!.push(line.trim());

      const datesMatch = SANITIZED_DATES_RE.exec(line);
      if (datesMatch) result.sanitizedDates! += Number(datesMatch[1]);

      const booleansMatch = SANITIZED_BOOLEANS_RE.exec(line);
      if (booleansMatch) result.sanitizedBooleans! += Number(booleansMatch[1]);

      const integersMatch = SANITIZED_INTEGERS_RE.exec(line);
      if (integersMatch) result.sanitizedIntegers! += Number(integersMatch[1]);

      const floatsMatch = SANITIZED_FLOATS_RE.exec(line);
      if (floatsMatch) result.sanitizedFloats! += Number(floatsMatch[1]);

      const fkMatch = SKIPPED_FK_RE.exec(line);
      if (fkMatch) result.skippedFkRows! += Number(fkMatch[1]);

      const skippedFilesMatch = SKIPPED_FILES_RE.exec(line);
      if (skippedFilesMatch) {
        result.skippedFiles!.push(...skippedFilesMatch[1].split(",").map((s) => s.trim()));
      }
    } else {
      const importedMatch = IMPORTED_RE.exec(line);
      if (importedMatch) {
        result.totalRecords = Number(importedMatch[1]);
        result.importedTableCount = Number(importedMatch[2]);
      }
    }
  }

  return result;
}

function printRowCountCheck(check: RowCountCheck): void {
  const labels: Record<RowCountCheck["status"], string> = {
    passed: `all ${check.tablesChecked} tables match the backup manifest`,
    failed: "FAILED",
    not_verified: "counts not verified (backup has no manifest)",
    not_run: "not run (import failed)",
  };
  process.stdout.write(`\nRow count check: ${labels[check.status]}\n`);
  for (const { modelName, expected, actual } of check.mismatches) {
    process.stdout.write(
      `  ${modelName}: expected ${expected}, ${actual === null ? "no matching model" : `found ${actual}`}\n`,
    );
  }
  if (check.error) {
    process.stdout.write(`  Error: ${check.error}\n`);
  }
}

function printReport(result: DryRunResult): void {
  const sep = "─".repeat(60);
  process.stdout.write(`\n${sep}\nDRY-RUN VALIDATOR REPORT\n${sep}\n`);
  process.stdout.write(`Scratch database: ${result.scratchDb}\n`);
  process.stdout.write(`Status:           ${result.success ? "PASSED" : "FAILED"}\n`);
  process.stdout.write(`\nImport summary\n`);
  process.stdout.write(`  Records imported:  ${result.totalRecords.toLocaleString("en-US")}\n`);
  process.stdout.write(`  Tables imported:   ${result.importedTableCount}\n`);
  if (result.skippedFiles.length > 0) {
    process.stdout.write(`  Skipped files:     ${result.skippedFiles.join(", ")}\n`);
  }

  printRowCountCheck(result.rowCountCheck);

  if (result.sanitizedDates > 0 || result.sanitizedBooleans > 0 || result.sanitizedIntegers > 0 || result.sanitizedFloats > 0 || result.skippedFkRows > 0) {
    process.stdout.write(`\nData coercion\n`);
    if (result.sanitizedDates > 0)    process.stdout.write(`  Invalid dates → null:   ${result.sanitizedDates.toLocaleString("en-US")}\n`);
    if (result.sanitizedBooleans > 0) process.stdout.write(`  SQLite booleans coerced: ${result.sanitizedBooleans.toLocaleString("en-US")}\n`);
    if (result.sanitizedIntegers > 0) process.stdout.write(`  Empty integer → null:   ${result.sanitizedIntegers.toLocaleString("en-US")}\n`);
    if (result.sanitizedFloats > 0)   process.stdout.write(`  Empty float → null:     ${result.sanitizedFloats.toLocaleString("en-US")}\n`);
    if (result.skippedFkRows > 0)     process.stdout.write(`  Orphaned FK rows skipped: ${result.skippedFkRows.toLocaleString("en-US")}\n`);
  }

  if (result.warnings.length > 0) {
    process.stdout.write(`\nWarnings (${result.warnings.length})\n`);
    for (const w of result.warnings) {
      process.stdout.write(`  ${w}\n`);
    }
  }

  if (result.errors.length > 0) {
    process.stdout.write(`\nErrors (${result.errors.length})\n`);
    for (const e of result.errors) {
      process.stdout.write(`  ${e}\n`);
    }
  }

  process.stdout.write(`${sep}\n`);
}

export async function runDryRunValidator(zipFilePath: string): Promise<DryRunResult> {
  const timestamp = Date.now();
  const scratchDb = `newsnexus_dry_run_${timestamp}`;

  process.stdout.write(`Creating scratch database: ${scratchDb}\n`);
  createScratchDb(scratchDb);

  let importSucceeded = false;
  let rawOutput = "";

  try {
    // Re-use the same entry point and runtime flags (e.g. ts-node registers)
    // so the child works whether the caller used `ts-node src/index.ts` or
    // `node dist/index.js`.
    const entryPoint = process.argv[1];
    const childEnv: NodeJS.ProcessEnv = {
      ...process.env,
      PG_DATABASE: scratchDb,
    };

    const proc = spawnSync(
      process.execPath,
      [...process.execArgv, entryPoint, "--zip_file", zipFilePath],
      {
        env: childEnv,
        encoding: "utf8",
        maxBuffer: 50 * 1024 * 1024,
      },
    );

    rawOutput = [proc.stdout ?? "", proc.stderr ?? ""].join("\n");
    const lines = rawOutput.split("\n").filter((l) => l.trim() !== "");

    const parsed = parseOutput(lines);

    importSucceeded = proc.status === 0;
    const rowCountCheck: RowCountCheck = importSucceeded
      ? await checkRowCounts(zipFilePath, scratchDb)
      : { status: "not_run", tablesChecked: 0, mismatches: [] };

    const result: DryRunResult = {
      scratchDb,
      success: importSucceeded && rowCountCheck.status !== "failed",
      rowCountCheck,
      totalRecords: parsed.totalRecords ?? 0,
      importedTableCount: parsed.importedTableCount ?? 0,
      skippedFiles: parsed.skippedFiles ?? [],
      warnings: parsed.warnings ?? [],
      errors: parsed.errors ?? [],
      sanitizedDates: parsed.sanitizedDates ?? 0,
      sanitizedBooleans: parsed.sanitizedBooleans ?? 0,
      sanitizedIntegers: parsed.sanitizedIntegers ?? 0,
      sanitizedFloats: parsed.sanitizedFloats ?? 0,
      skippedFkRows: parsed.skippedFkRows ?? 0,
    };

    if (proc.error) {
      result.errors.unshift(`Process error: ${proc.error.message}`);
    }

    printReport(result);
    return result;
  } finally {
    process.stdout.write(`Dropping scratch database: ${scratchDb}\n`);
    try {
      dropScratchDb(scratchDb);
    } catch (cleanupError) {
      const msg = cleanupError instanceof Error ? cleanupError.message : String(cleanupError);
      process.stderr.write(`Warning: failed to drop scratch database ${scratchDb}: ${msg}\n`);
    }
    if (!importSucceeded) {
      process.stderr.write(`\nRaw child output:\n${rawOutput}\n`);
    }
  }
}
