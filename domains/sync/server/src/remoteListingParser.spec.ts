import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { parseRemoteListing, RemoteListingFormatError } from "./remoteListingParser";

const fixture = (name: string) =>
  readFileSync(`${import.meta.dir}/testing/fixtures/${name}`, "utf8");

const fileNode = (overrides: Record<string, unknown> = {}) => ({
  name: { ok: true, value: "a.txt" },
  type: "file",
  modificationTime: "2026-01-01T00:00:00.000Z",
  totalStorageSize: 93,
  activeRevision: { claimedSize: 15, claimedDigests: { sha1: "abc" } },
  ...overrides,
});

describe("parseRemoteListing with output recorded from proton-drive 0.9.0", () => {
  test("reads a folder and a file, using the claimed size instead of the encrypted size", () => {
    expect(parseRemoteListing(fixture("listFolder.json"))).toEqual([
      {
        name: "sub",
        isFolder: true,
        size: 0,
        modifiedAtMs: Date.parse("2026-12-07T13:47:26.000Z"),
        isSyncable: true,
      },
      {
        name: "probe-a.txt",
        isFolder: false,
        size: 15,
        modifiedAtMs: Date.parse("2026-12-07T13:47:27.000Z"),
        isSyncable: true,
        digest: "9bf8494d90d0a368d11c552fb72ee65c4377e152",
      },
    ]);
  });

  test("flags a Proton Docs document as not syncable instead of rejecting it", () => {
    const [item] = parseRemoteListing(fixture("listWithProtonDoc.json"));
    expect(item).toMatchObject({ name: "Untitled document", isFolder: false, isSyncable: false });
  });

  test("reads an empty folder listing as no items", () => {
    expect(parseRemoteListing(fixture("listEmpty.json"))).toEqual([]);
  });
});

describe("parseRemoteListing rejects what it cannot trust", () => {
  const reject = (stdout: string) =>
    expect(() => parseRemoteListing(stdout)).toThrow(RemoteListingFormatError);

  test("output that is not JSON", () => reject("oops"));
  test("output that is not a list", () => reject("{}"));
  test("a name that could not be decrypted", () =>
    reject(JSON.stringify([fileNode({ name: { ok: false, error: "x" } })])));
  test("an item without a name", () => reject(JSON.stringify([fileNode({ name: undefined })])));
  test("an item without a modification time", () =>
    reject(JSON.stringify([fileNode({ modificationTime: undefined })])));
  test("a file without a revision size", () =>
    reject(JSON.stringify([fileNode({ activeRevision: {} })])));
  test("an unsupported node type", () => reject(JSON.stringify([fileNode({ type: "album" })])));
});

describe("parseRemoteListing optional fields", () => {
  test("leaves the digest empty when the revision has none", () => {
    const [item] = parseRemoteListing(
      JSON.stringify([fileNode({ activeRevision: { claimedSize: 3 } })]),
    );
    expect(item?.digest).toBeUndefined();
  });
});
