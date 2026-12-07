import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { runBunScript, useTempDirectory } from "@proton-drive-unofficial/test-support";

const SCRIPT = join(import.meta.dir, "fetchProtonDriveCli.ts");
const UNSUPPORTED_TARGET = "riscv64-unknown-linux-gnu";

const project = useTempDirectory("fetch-cli");

describe("fetchProtonDriveCli", () => {
  test("refuses a target the manifest has no build for and downloads nothing", async () => {
    const result = await runBunScript([SCRIPT, `--target=${UNSUPPORTED_TARGET}`], {
      cwd: project(),
    });
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain(`No Proton Drive CLI build for ${UNSUPPORTED_TARGET}`);
    expect(await readdir(project())).toEqual([]);
  });
});
