import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { CONFLICT_LABEL, NOT_LOGGED_IN_MESSAGE, SyncEventType } from "./constants";
import { CliCommandError } from "./protonDriveCli";
import { FileStateStore } from "./stateStore";
import { MassDeletionError, SyncEngine } from "./syncEngine";
import { FolderBackedDriveCli } from "./testing/folderBackedDriveCli";
import type { SyncEvent } from "./types";

const REMOTE_ROOT = "/my-files/Sync";
const FUTURE_OFFSET_MS = 60_000;
const FIXED_NOW = new Date("2026-01-01T00:00:00.000Z");
const MASS_FILE_COUNT = 12;

let workspace: string;
let localDir: string;
let cli: FolderBackedDriveCli;
let events: SyncEvent[];
let engine: SyncEngine;

beforeEach(async () => {
  workspace = await mkdtemp(join(tmpdir(), "pds-"));
  localDir = join(workspace, "local");
  const remoteDir = join(workspace, "remote");
  await mkdir(localDir);
  await mkdir(remoteDir);
  cli = new FolderBackedDriveCli(REMOTE_ROOT, remoteDir);
  events = [];
  engine = new SyncEngine({
    localRoot: localDir,
    remoteRoot: REMOTE_ROOT,
    cli,
    stateStore: new FileStateStore(join(workspace, "state", "state.json")),
    onEvent: (event) => events.push(event),
    clock: () => FIXED_NOW,
  });
});

afterEach(async () => {
  await rm(workspace, { recursive: true, force: true });
});

const writeLocal = (path: string, content: string) => writeAt(join(localDir, path), content);
const writeRemote = (path: string, content: string) => writeAt(join(cli.directory, path), content);
const readLocal = (path: string) => readFile(join(localDir, path), "utf8");
const readRemote = (path: string) => readFile(join(cli.directory, path), "utf8");

async function writeAt(path: string, content: string) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

async function touchFuture(path: string) {
  const future = new Date(Date.now() + FUTURE_OFFSET_MS);
  await utimes(path, future, future);
}

describe("SyncEngine two-way sync", () => {
  test("uploads new local files, creating missing remote folders", async () => {
    await writeLocal("docs/deep/a.txt", "hello");
    await engine.runCycle();
    expect(await readRemote("docs/deep/a.txt")).toBe("hello");
  });

  test("downloads new remote files", async () => {
    await writeRemote("b.txt", "remote");
    await engine.runCycle();
    expect(await readLocal("b.txt")).toBe("remote");
  });

  test("is idempotent: a second cycle applies no actions", async () => {
    await writeLocal("a.txt", "one");
    await engine.runCycle();
    events.length = 0;
    await engine.runCycle();
    const completed = events.find((event) => event.type === SyncEventType.CycleCompleted);
    expect(completed?.counts).toEqual({});
  });

  test("propagates a local edit to the remote", async () => {
    await writeLocal("a.txt", "v1");
    await engine.runCycle();
    await writeLocal("a.txt", "version two");
    await engine.runCycle();
    expect(await readRemote("a.txt")).toBe("version two");
  });

  test("propagates a remote edit to local", async () => {
    await writeLocal("a.txt", "v1");
    await engine.runCycle();
    await writeRemote("a.txt", "edited remotely");
    await touchFuture(join(cli.directory, "a.txt"));
    await engine.runCycle();
    expect(await readLocal("a.txt")).toBe("edited remotely");
  });

  test("propagates a local deletion to the remote trash", async () => {
    await writeLocal("a.txt", "v1");
    await engine.runCycle();
    await rm(join(localDir, "a.txt"));
    await engine.runCycle();
    expect(existsSync(join(cli.directory, "a.txt"))).toBe(false);
  });

  test("propagates a remote deletion to local", async () => {
    await writeLocal("a.txt", "v1");
    await engine.runCycle();
    await rm(join(cli.directory, "a.txt"));
    await engine.runCycle();
    expect(existsSync(join(localDir, "a.txt"))).toBe(false);
  });

  test("keeps both versions when both sides changed", async () => {
    await writeLocal("a.txt", "v1");
    await engine.runCycle();
    await writeLocal("a.txt", "local edit");
    await writeRemote("a.txt", "remote edit!");
    await touchFuture(join(cli.directory, "a.txt"));
    await engine.runCycle();

    expect(await readLocal("a.txt")).toBe("remote edit!");
    const copyName = (await readdir(localDir)).find((name) => name.includes(CONFLICT_LABEL));
    expect(copyName).toBeDefined();
    expect(await readLocal(copyName as string)).toBe("local edit");
    expect(await readRemote(copyName as string)).toBe("local edit");
  });

  test("retries a failed upload on the next cycle without losing the file", async () => {
    await writeLocal("a.txt", "v1");
    cli.failingUploads.add("a.txt");
    await engine.runCycle();
    expect(events.some((event) => event.type === SyncEventType.ActionFailed)).toBe(true);

    cli.failingUploads.clear();
    await engine.runCycle();
    expect(await readRemote("a.txt")).toBe("v1");
  });

  test("skips unsupported remote documents and never uploads a local file over one", async () => {
    cli.unsupportedPaths = ["notes"];
    await writeLocal("notes", "a local file with the same name");
    await writeLocal("a.txt", "kept");
    await engine.runCycle();

    expect(existsSync(join(cli.directory, "notes"))).toBe(false);
    expect(await readRemote("a.txt")).toBe("kept");
    const completed = events.find((event) => event.type === SyncEventType.CycleCompleted);
    expect(completed?.counts).toEqual({ upload: 1, unsupported: 1 });
  });

  test("refuses to apply a mass deletion", async () => {
    for (let index = 0; index < MASS_FILE_COUNT; index += 1) {
      await writeLocal(`f${index}.txt`, `content ${index}`);
    }
    await engine.runCycle();
    await rm(cli.directory, { recursive: true });
    await mkdir(cli.directory);

    await expect(engine.runCycle()).rejects.toBeInstanceOf(MassDeletionError);
    expect((await readdir(localDir)).length).toBe(MASS_FILE_COUNT);
    expect(events.at(-1)?.type).toBe(SyncEventType.CycleFailed);
  });

  test("asks for a login when the CLI says the user is logged out", async () => {
    cli.listingError = new CliCommandError([], {
      exitCode: 1,
      stdout: "",
      stderr: `${NOT_LOGGED_IN_MESSAGE}\n`,
    });
    await expect(engine.runCycle()).rejects.toThrow();
    const types = events.map((event) => event.type);
    expect(types).toContain(SyncEventType.AuthRequired);
    expect(types.at(-1)).toBe(SyncEventType.CycleFailed);
  });

  test("does not ask for a login on other failures", async () => {
    cli.listingError = new Error("network down");
    await expect(engine.runCycle()).rejects.toThrow("network down");
    expect(events.map((event) => event.type)).not.toContain(SyncEventType.AuthRequired);
  });
});
