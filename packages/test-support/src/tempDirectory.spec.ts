import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { useTempDirectory } from "./tempDirectory";

const PREFIX = "temp-directory-spec";
const FILE_NAME = "file.txt";

describe("useTempDirectory", () => {
  const directory = useTempDirectory(PREFIX);
  const seenDirectories: string[] = [];

  test("provides an existing directory named after the prefix", () => {
    seenDirectories.push(directory());
    expect(existsSync(directory())).toBe(true);
    expect(directory()).toContain(PREFIX);
  });

  test("removes the directory with its content once the test ended", async () => {
    await writeFile(join(directory(), FILE_NAME), "content");
    seenDirectories.push(directory());
    expect(seenDirectories[0] && existsSync(seenDirectories[0])).toBe(false);
  });

  test("gives every test its own directory", () => {
    expect(seenDirectories).not.toContain(directory());
  });
});
