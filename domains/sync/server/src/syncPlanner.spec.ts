import { describe, expect, test } from "bun:test";
import { SyncActionType } from "./constants";
import { planSync } from "./syncPlanner";
import type { LocalFile, RemoteFile, SyncState } from "./types";

const PATH = "docs/a.txt";
const SIGNATURE = { size: 10, modifiedAtMs: 1000 };

const local = (hash = "h1", size = 10): LocalFile => ({
  path: PATH,
  hash,
  signature: { size, modifiedAtMs: 1 },
});
const remote = (modifiedAtMs = 1000, size = 10): RemoteFile => ({
  path: PATH,
  signature: { size, modifiedAtMs },
});
const tracked: SyncState = {
  [PATH]: {
    localHash: "h1",
    localSignature: { size: 10, modifiedAtMs: 1 },
    remoteSignature: SIGNATURE,
  },
};

const typesOf = (input: Parameters<typeof planSync>[0]) =>
  planSync(input).map((action) => action.type);

describe("planSync for untracked files", () => {
  test("uploads a file that exists only locally", () => {
    expect(typesOf({ local: [local()], remote: [], state: {} })).toEqual([SyncActionType.Upload]);
  });

  test("downloads a file that exists only remotely", () => {
    expect(typesOf({ local: [], remote: [remote()], state: {} })).toEqual([
      SyncActionType.Download,
    ]);
  });

  test("adopts files present on both sides with the same size", () => {
    expect(typesOf({ local: [local()], remote: [remote()], state: {} })).toEqual([
      SyncActionType.Adopt,
    ]);
  });

  test("adopts files with the same size and a matching digest", () => {
    const withDigest = { path: PATH, signature: { size: 10, modifiedAtMs: 1000, digest: "h1" } };
    expect(typesOf({ local: [local("h1")], remote: [withDigest], state: {} })).toEqual([
      SyncActionType.Adopt,
    ]);
  });

  test("flags a conflict when sizes match but the digests differ", () => {
    const withDigest = { path: PATH, signature: { size: 10, modifiedAtMs: 1000, digest: "other" } };
    expect(typesOf({ local: [local("h1")], remote: [withDigest], state: {} })).toEqual([
      SyncActionType.Conflict,
    ]);
  });

  test("flags a conflict when both sides differ in size and nothing is tracked", () => {
    expect(typesOf({ local: [local("h1", 5)], remote: [remote()], state: {} })).toEqual([
      SyncActionType.Conflict,
    ]);
  });
});

describe("planSync for tracked files", () => {
  test("does nothing when neither side changed", () => {
    expect(typesOf({ local: [local()], remote: [remote()], state: tracked })).toEqual([]);
  });

  test("uploads when only the local content changed", () => {
    expect(typesOf({ local: [local("h2")], remote: [remote()], state: tracked })).toEqual([
      SyncActionType.Upload,
    ]);
  });

  test("downloads when only the remote file changed", () => {
    expect(typesOf({ local: [local()], remote: [remote(2000)], state: tracked })).toEqual([
      SyncActionType.Download,
    ]);
  });

  test("flags a conflict when both sides changed", () => {
    expect(typesOf({ local: [local("h2")], remote: [remote(2000)], state: tracked })).toEqual([
      SyncActionType.Conflict,
    ]);
  });

  test("deletes locally when the remote file was removed and local is unchanged", () => {
    expect(typesOf({ local: [local()], remote: [], state: tracked })).toEqual([
      SyncActionType.DeleteLocal,
    ]);
  });

  test("re-uploads when the remote file was removed but local changed", () => {
    expect(typesOf({ local: [local("h2")], remote: [], state: tracked })).toEqual([
      SyncActionType.Upload,
    ]);
  });

  test("deletes remotely when the local file was removed and remote is unchanged", () => {
    expect(typesOf({ local: [], remote: [remote()], state: tracked })).toEqual([
      SyncActionType.DeleteRemote,
    ]);
  });

  test("re-downloads when the local file was removed but remote changed", () => {
    expect(typesOf({ local: [], remote: [remote(2000)], state: tracked })).toEqual([
      SyncActionType.Download,
    ]);
  });

  test("forgets a tracked file that vanished on both sides", () => {
    expect(typesOf({ local: [], remote: [], state: tracked })).toEqual([SyncActionType.Forget]);
  });
});
