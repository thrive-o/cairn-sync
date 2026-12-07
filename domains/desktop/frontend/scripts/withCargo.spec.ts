import { beforeEach, describe, expect, test } from "bun:test";
import { join } from "node:path";
import { runBunScript, SYSTEM_PATH, useTempDirectory } from "@proton-drive-unofficial/test-support";

const SCRIPT = join(import.meta.dir, "withCargo.ts");
const FAILING_EXIT_CODE = 7;
const CARGO_BIN_SEGMENTS = [".cargo", "bin"];
const SHELL = "sh";
const SHELL_COMMAND_FLAG = "-c";
const PRINT_PATH = "echo $PATH";

const home = useTempDirectory("with-cargo");
let printedPath: string;

describe("withCargo", () => {
  beforeEach(async () => {
    printedPath = (await run(SHELL, SHELL_COMMAND_FLAG, PRINT_PATH)).stdout.trim();
  });

  test("puts ~/.cargo/bin first on the PATH of the command", () => {
    expect(printedPath.startsWith(join(home(), ...CARGO_BIN_SEGMENTS))).toBe(true);
  });

  test("keeps the existing PATH after the cargo directory", () => {
    expect(printedPath.endsWith(`:${SYSTEM_PATH}`)).toBe(true);
  });

  test("exits with the exit code of the command", async () => {
    const result = await run(SHELL, SHELL_COMMAND_FLAG, `exit ${FAILING_EXIT_CODE}`);
    expect(result.exitCode).toBe(FAILING_EXIT_CODE);
  });
});

function run(...command: string[]) {
  return runBunScript([SCRIPT, ...command], {
    cwd: home(),
    env: { HOME: home(), PATH: SYSTEM_PATH },
  });
}
