jest.mock("../../src/modules/logger", () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const mockCreateBackup = jest.fn();
jest.mock("@newsnexus/db-manager", () => ({
  createDatabaseBackupZipFile: mockCreateBackup,
}));

import { createDatabaseBackupZipFile } from "../../src/modules/adminDb";

// Table export behavior is tested in db-manager.
describe("adminDb module", () => {
  beforeEach(() => {
    mockCreateBackup.mockReset();
    mockCreateBackup.mockResolvedValue({ backupPath: "/backups/db_backup_1.zip" });
  });

  test("returns the ZIP path from the db-manager exporter", async () => {
    await expect(createDatabaseBackupZipFile()).resolves.toBe("/backups/db_backup_1.zip");
    expect(mockCreateBackup).toHaveBeenCalledWith({ suffix: "" });
  });

  test("passes the filename suffix", async () => {
    await createDatabaseBackupZipFile("_last_before_db_delete");
    expect(mockCreateBackup).toHaveBeenCalledWith({ suffix: "_last_before_db_delete" });
  });

  test("refuses a second backup until the first one finishes", async () => {
    let finishFirst: (value: { backupPath: string }) => void = () => undefined;
    mockCreateBackup.mockReturnValueOnce(
      new Promise((resolve) => {
        finishFirst = resolve;
      }),
    );

    const first = createDatabaseBackupZipFile();
    await expect(createDatabaseBackupZipFile()).rejects.toMatchObject({
      code: "BACKUP_IN_PROGRESS",
    });
    expect(mockCreateBackup).toHaveBeenCalledTimes(1);

    finishFirst({ backupPath: "/backups/first.zip" });
    await expect(first).resolves.toBe("/backups/first.zip");
    await expect(createDatabaseBackupZipFile()).resolves.toBe("/backups/db_backup_1.zip");
  });

  test("allows a new backup after a failure", async () => {
    mockCreateBackup.mockRejectedValueOnce(new Error("disk full"));

    await expect(createDatabaseBackupZipFile()).rejects.toThrow("disk full");
    await expect(createDatabaseBackupZipFile()).resolves.toBe("/backups/db_backup_1.zip");
  });
});
