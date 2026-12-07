import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { runBunScript, SYSTEM_PATH } from "./runScript";
import { useTempDirectory } from "./tempDirectory";

const FAILING_EXIT_CODE = 3;
const SCRIPT_NAME = "script.ts";
const OUTPUT = "out";
const ERROR_OUTPUT = "err";
const EXTRA_VARIABLE = "value";
const CUSTOM_PATH = "/custom/path";

const directory = useTempDirectory("run-script");

describe("runBunScript", () => {
  test("captures stdout, stderr and a zero exit code", async () => {
    const result = await run(`console.log("${OUTPUT}"); console.error("${ERROR_OUTPUT}");`);
    expect(result).toEqual({ exitCode: 0, stdout: `${OUTPUT}\n`, stderr: `${ERROR_OUTPUT}\n` });
  });

  test("reports the exit code of a failing script", async () => {
    const result = await run(`process.exit(${FAILING_EXIT_CODE});`);
    expect(result.exitCode).toBe(FAILING_EXIT_CODE);
  });

  test("starts from a minimal environment plus the given variables", async () => {
    const result = await run("console.log(process.env.PATH, process.env.EXTRA);", {
      EXTRA: EXTRA_VARIABLE,
    });
    expect(result.stdout.trim().endsWith(`${SYSTEM_PATH} ${EXTRA_VARIABLE}`)).toBe(true);
  });

  test("lets the given variables override the defaults", async () => {
    const result = await run("console.log(process.env.PATH);", { PATH: CUSTOM_PATH });
    expect(result.stdout.trim()).toBe(CUSTOM_PATH);
  });
});

async function run(code: string, env: Record<string, string> = {}) {
  const script = join(directory(), SCRIPT_NAME);
  await Bun.write(script, code);
  return runBunScript([script], { cwd: directory(), env });
}
