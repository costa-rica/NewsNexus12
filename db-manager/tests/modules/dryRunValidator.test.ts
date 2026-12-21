import AdmZip from "adm-zip";
import fs from "fs";
import os from "os";
import path from "path";

const events: string[] = [];
const mockSpawnSync = jest.fn();
const mockExecFileSync = jest.fn();
jest.mock("child_process", () => ({
  spawnSync: (...args: unknown[]) => mockSpawnSync(...args),
  execFileSync: (...args: unknown[]) => mockExecFileSync(...args),
}));

const mockSequelizeConstructor = jest.fn();
const mockQuery = jest.fn();
jest.mock("sequelize", () => ({
  ...jest.requireActual("sequelize"),
  Sequelize: class {
    constructor(options: unknown) {
      mockSequelizeConstructor(options);
    }
    query = mockQuery;
    close = async (): Promise<void> => {
      events.push("close");
    };
  },
}));

const mockLiveQuery = jest.fn();
jest.mock("@newsnexus/db-models", () => ({
  initModels: jest.fn(),
  sequelize: { query: mockLiveQuery },
  Article: { getTableName: () => ({ tableName: "Articles", schema: "public" }) },
  User: { getTableName: () => "Users" },
}));

jest.mock("../../src/config/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

import * as db from "@newsnexus/db-models";
import { runDryRunValidator } from "../../src/modules/dryRunValidator";

describe("dry-run validator row count check", () => {
  let tempDir: string;
  let originalEnv: NodeJS.ProcessEnv;
  let output: string;

  function writeZip(manifest?: unknown): string {
    const zip = new AdmZip();
    zip.addFile("Article.csv", Buffer.from('"id"\n1'));
    if (manifest !== undefined) {
      const text = typeof manifest === "string" ? manifest : JSON.stringify(manifest);
      zip.addFile("manifest.json", Buffer.from(text));
    }
    const zipPath = path.join(tempDir, "backup.zip");
    zip.writeZip(zipPath);
    return zipPath;
  }

  function manifestWith(counts: Record<string, number>): unknown {
    return {
      version: 1,
      models: Object.entries(counts).map(([modelName, rowCount]) => ({ modelName, rowCount })),
    };
  }

  function mockCounts(counts: Record<string, string>): void {
    mockQuery.mockImplementation(async (sql: string) => {
      const table = Object.keys(counts).find((name) => sql.includes(`"${name}"`));
      return [{ count: counts[table as string] }];
    });
  }

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "dry-run-test-"));
    originalEnv = { ...process.env };
    process.env.PG_DATABASE = "live_database";
    events.length = 0;
    output = "";
    jest.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      output += String(chunk);
      return true;
    });
    jest.spyOn(process.stderr, "write").mockImplementation(() => true);
    mockSpawnSync.mockReturnValue({ status: 0, stdout: "", stderr: "" });
    mockExecFileSync.mockImplementation((command: string) => {
      if (command.endsWith("dropdb")) {
        events.push("dropdb");
      }
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = originalEnv;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("passes when every table matches, including an empty one", async () => {
    mockCounts({ Articles: "2", Users: "0" });

    const result = await runDryRunValidator(writeZip(manifestWith({ Article: 2, User: 0 })));

    expect(result.success).toBe(true);
    expect(result.rowCountCheck).toEqual({
      status: "passed",
      tablesChecked: 2,
      mismatches: [],
    });
    expect(db.initModels).toHaveBeenCalled();
    expect(mockQuery.mock.calls.map(([sql]) => sql)).toEqual([
      'SELECT COUNT(*) AS "count" FROM "public"."Articles";',
      'SELECT COUNT(*) AS "count" FROM "Users";',
    ]);
    expect(events).toEqual(["close", "dropdb"]);
  });

  it("counts in the scratch database, never the configured one", async () => {
    mockCounts({ Articles: "1" });

    const result = await runDryRunValidator(writeZip(manifestWith({ Article: 1 })));

    const options = mockSequelizeConstructor.mock.calls[0][0];
    expect(options.database).toBe(result.scratchDb);
    expect(options.database).toMatch(/^newsnexus_dry_run_\d+$/);
    expect(mockLiveQuery).not.toHaveBeenCalled();
  });

  it("fails on a short table even though the import exits with 0", async () => {
    mockCounts({ Articles: "1", Users: "3" });

    const result = await runDryRunValidator(writeZip(manifestWith({ Article: 2, User: 3 })));

    expect(result.success).toBe(false);
    expect(result.rowCountCheck.mismatches).toEqual([
      { modelName: "Article", expected: 2, actual: 1 },
    ]);
    expect(output).toContain("Status:           FAILED");
    expect(output).toContain("Article: expected 2, found 1");
  });

  it("fails when the manifest names an unknown model", async () => {
    const result = await runDryRunValidator(writeZip(manifestWith({ Retired: 4 })));

    expect(result.success).toBe(false);
    expect(output).toContain("Retired: expected 4, no matching model");
  });

  it("fails on a query error and still closes before dropping", async () => {
    mockQuery.mockRejectedValue(new Error("relation does not exist"));

    const result = await runDryRunValidator(writeZip(manifestWith({ Article: 1 })));

    expect(result.success).toBe(false);
    expect(result.rowCountCheck.error).toBe("relation does not exist");
    expect(events).toEqual(["close", "dropdb"]);
  });

  it.each([
    ["broken JSON", "{not json"],
    ["an unsupported version", { version: 2, models: [{ modelName: "Article", rowCount: 1 }] }],
    ["no tables", { version: 1, models: [] }],
    ["an invalid row count", { version: 1, models: [{ modelName: "Article", rowCount: "1" }] }],
  ])("fails when the manifest has %s", async (_case, manifest) => {
    const result = await runDryRunValidator(writeZip(manifest));

    expect(result.success).toBe(false);
    expect(result.rowCountCheck.status).toBe("failed");
    expect(result.rowCountCheck.error).toBeDefined();
    expect(events).toEqual(["dropdb"]);
  });

  it("keeps the import result when an older backup has no manifest", async () => {
    const result = await runDryRunValidator(writeZip());

    expect(result.success).toBe(true);
    expect(result.rowCountCheck.status).toBe("not_verified");
    expect(output).toContain("counts not verified");
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("skips the check when the import fails", async () => {
    mockSpawnSync.mockReturnValue({ status: 1, stdout: "", stderr: "import failed" });

    const result = await runDryRunValidator(writeZip(manifestWith({ Article: 1 })));

    expect(result.success).toBe(false);
    expect(result.rowCountCheck.status).toBe("not_run");
    expect(mockQuery).not.toHaveBeenCalled();
    expect(events).toEqual(["dropdb"]);
  });
});
