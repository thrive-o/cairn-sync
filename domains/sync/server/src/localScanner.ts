import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  HASH_ALGORITHM,
  HASH_ENCODING,
  IGNORED_FILE_NAMES,
  IGNORED_FILE_PREFIXES,
  IGNORED_FILE_SUFFIXES,
  POSIX_SEPARATOR,
} from "./constants";
import { sameSignature } from "./signature";
import type { FileSignature, LocalFile, SyncState } from "./types";

export async function scanLocal(root: string, previous: SyncState): Promise<LocalFile[]> {
  const files: LocalFile[] = [];
  await walk(root, "", previous, files);
  return files;
}

async function walk(root: string, relativeFolder: string, previous: SyncState, out: LocalFile[]) {
  const entries = await readdir(join(root, relativeFolder), { withFileTypes: true });
  for (const entry of entries) {
    if (isIgnored(entry.name)) continue;
    const relativePath = relativeFolder
      ? `${relativeFolder}${POSIX_SEPARATOR}${entry.name}`
      : entry.name;
    if (entry.isDirectory()) await walk(root, relativePath, previous, out);
    else if (entry.isFile()) out.push(await describeFile(root, relativePath, previous));
  }
}

async function describeFile(
  root: string,
  relativePath: string,
  previous: SyncState,
): Promise<LocalFile> {
  const absolutePath = join(root, relativePath);
  const stats = await stat(absolutePath);
  const signature: FileSignature = { size: stats.size, modifiedAtMs: Math.trunc(stats.mtimeMs) };
  const cached = previous[relativePath];
  const hash =
    cached && sameSignature(cached.localSignature, signature)
      ? cached.localHash
      : await hashFile(absolutePath);
  return { path: relativePath, hash, signature };
}

function hashFile(absolutePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash(HASH_ALGORITHM);
    createReadStream(absolutePath)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest(HASH_ENCODING)));
  });
}

function isIgnored(name: string): boolean {
  return (
    IGNORED_FILE_NAMES.includes(name) ||
    IGNORED_FILE_PREFIXES.some((prefix) => name.startsWith(prefix)) ||
    IGNORED_FILE_SUFFIXES.some((suffix) => name.endsWith(suffix))
  );
}
