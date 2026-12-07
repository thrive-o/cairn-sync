import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { scanLocal } from "./localScanner";
import type { SyncState } from "./types";

const EMPTY_HASH_OF_HELLO = "aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d";

let root: string;

async function write(relativePath: string, content = "hello") {
  const path = join(root, relativePath);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "scanner-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("scanLocal", () => {
  test("lists files recursively with posix relative paths and SHA-1 hashes", async () => {
    await write("a.txt");
    await write("docs/b.txt");
    const files = await scanLocal(root, {});
    expect(files.map((file) => file.path).sort()).toEqual(["a.txt", "docs/b.txt"]);
    expect(files.every((file) => file.hash === EMPTY_HASH_OF_HELLO)).toBe(true);
  });

  test("skips editor, lock and partial download files", async () => {
    for (const name of [".DS_Store", "x.part", "x.tmp", "x~", ".~lock.x#", ".#x", "Thumbs.db"]) {
      await write(name);
    }
    await write("real.txt");
    expect((await scanLocal(root, {})).map((file) => file.path)).toEqual(["real.txt"]);
  });

  test("reuses the saved hash when size and modification time are unchanged", async () => {
    await write("a.txt");
    const [first] = await scanLocal(root, {});
    const signature = (first as NonNullable<typeof first>).signature;
    const previous: SyncState = {
      "a.txt": { localHash: "cached", localSignature: signature, remoteSignature: signature },
    };
    expect((await scanLocal(root, previous))[0]?.hash).toBe("cached");
  });

  test("hashes again when the file changed", async () => {
    await write("a.txt");
    const [first] = await scanLocal(root, {});
    const signature = (first as NonNullable<typeof first>).signature;
    const previous: SyncState = {
      "a.txt": { localHash: "cached", localSignature: signature, remoteSignature: signature },
    };
    await write("a.txt", "changed!");
    const later = new Date(Date.now() + 5000);
    await utimes(join(root, "a.txt"), later, later);
    expect((await scanLocal(root, previous))[0]?.hash).not.toBe("cached");
  });
});
