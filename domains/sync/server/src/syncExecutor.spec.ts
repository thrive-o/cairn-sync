import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SyncActionType } from "./constants";
import { SyncExecutor } from "./syncExecutor";
import { FolderBackedDriveCli } from "./testing/folderBackedDriveCli";

const REMOTE_ROOT = "/my-files/Sync";
const FIXED_TIME = new Date("2026-01-02T03:04:05.000Z");

let local: string;
let remote: string;
let executor: SyncExecutor;

beforeEach(async () => {
  local = await mkdtemp(join(tmpdir(), "exec-local-"));
  remote = await mkdtemp(join(tmpdir(), "exec-remote-"));
  executor = new SyncExecutor({
    localRoot: local,
    remoteRoot: REMOTE_ROOT,
    cli: new FolderBackedDriveCli(REMOTE_ROOT, remote),
    knownRemoteFolders: [],
    clock: () => FIXED_TIME,
  });
});

afterEach(async () => {
  await rm(local, { recursive: true, force: true });
  await rm(remote, { recursive: true, force: true });
});

describe("SyncExecutor", () => {
  test("uploads a file, creating its remote ancestors", async () => {
    await mkdir(join(local, "docs"), { recursive: true });
    await writeFile(join(local, "docs", "a.txt"), "data");
    await executor.apply({ type: SyncActionType.Upload, path: "docs/a.txt" });
    expect(await readFile(join(remote, "docs", "a.txt"), "utf8")).toBe("data");
  });

  test("downloads a file into its local folder", async () => {
    await mkdir(join(remote, "docs"), { recursive: true });
    await writeFile(join(remote, "docs", "b.txt"), "remote");
    await executor.apply({ type: SyncActionType.Download, path: "docs/b.txt" });
    expect(await readFile(join(local, "docs", "b.txt"), "utf8")).toBe("remote");
  });

  test("deletes a local file when asked to, even if it is already gone", async () => {
    await writeFile(join(local, "c.txt"), "x");
    await executor.apply({ type: SyncActionType.DeleteLocal, path: "c.txt" });
    await executor.apply({ type: SyncActionType.DeleteLocal, path: "c.txt" });
    expect(existsSync(join(local, "c.txt"))).toBe(false);
  });

  test("does nothing on the disk for adopt and forget", async () => {
    await writeFile(join(local, "d.txt"), "x");
    await executor.apply({ type: SyncActionType.Adopt, path: "d.txt" });
    await executor.apply({ type: SyncActionType.Forget, path: "d.txt" });
    expect(await readFile(join(local, "d.txt"), "utf8")).toBe("x");
  });
});
