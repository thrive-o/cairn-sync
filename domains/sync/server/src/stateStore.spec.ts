import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileStateStore } from "./stateStore";
import type { SyncState } from "./types";

const SIGNATURE = { size: 1, modifiedAtMs: 1 };
const STATE: SyncState = {
  "a.txt": { localHash: "h", localSignature: SIGNATURE, remoteSignature: SIGNATURE },
};

let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "state-store-"));
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("FileStateStore", () => {
  test("starts with an empty state when the file does not exist yet", async () => {
    expect(await new FileStateStore(join(directory, "state.json")).load()).toEqual({});
  });

  test("loads what was saved, creating missing folders", async () => {
    const store = new FileStateStore(join(directory, "nested", "state.json"));
    await store.save(STATE);
    expect(await store.load()).toEqual(STATE);
  });

  test("leaves no temporary file behind after saving", async () => {
    await new FileStateStore(join(directory, "state.json")).save(STATE);
    expect(await readdir(directory)).toEqual(["state.json"]);
  });

  test("reports a corrupt state file instead of silently resetting it", async () => {
    const path = join(directory, "state.json");
    await Bun.write(path, "{not json");
    await expect(new FileStateStore(path).load()).rejects.toThrow();
  });
});
