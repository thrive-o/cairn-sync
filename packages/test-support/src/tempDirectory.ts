import { afterEach, beforeEach } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function useTempDirectory(prefix: string): () => string {
  let directory = "";
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), `${prefix}-`));
  });
  afterEach(() => rm(directory, { recursive: true, force: true }));
  return () => directory;
}
