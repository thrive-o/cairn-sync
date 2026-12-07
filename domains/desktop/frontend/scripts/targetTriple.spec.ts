import { beforeEach, describe, expect, test } from "bun:test";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  EXECUTABLE_MODE,
  runBunScript,
  useTempDirectory,
} from "@proton-drive-unofficial/test-support";

const TARGET_MODULE = join(import.meta.dir, "targetTriple.ts");
const HOST_TRIPLE = "x86_64-unknown-linux-gnu";
const EXPLICIT_TARGET = "aarch64-unknown-linux-gnu";
const RESOLVE_SCRIPT = `import { resolveTargetTriple } from ${JSON.stringify(TARGET_MODULE)};
console.log(await resolveTargetTriple());`;
const FAKE_RUSTC = `#!/bin/sh\necho "rustc 1.0.0"\necho "host: ${HOST_TRIPLE}"\n`;
const PATH_SEPARATOR = ":";

const workDirectory = useTempDirectory("target-triple");
let resolveScript: string;
let fakeRustcDirectory: string;
let emptyHome: string;

describe("resolveTargetTriple", () => {
  beforeEach(async () => {
    fakeRustcDirectory = join(workDirectory(), "bin");
    emptyHome = join(workDirectory(), "home");
    resolveScript = join(workDirectory(), "resolve.ts");
    await mkdir(fakeRustcDirectory);
    await mkdir(emptyHome);
    await writeFile(resolveScript, RESOLVE_SCRIPT);
    await installFakeRustc();
  });

  test("prefers an explicit --target argument", async () => {
    const result = await resolve([`--target=${EXPLICIT_TARGET}`]);
    expect(result.stdout.trim()).toBe(EXPLICIT_TARGET);
  });

  test("falls back to the host triple reported by rustc", async () => {
    const result = await resolve([], fakeRustcDirectory);
    expect(result.stdout.trim()).toBe(HOST_TRIPLE);
  });

  test("explains how to install Rust when rustc cannot be found", async () => {
    const result = await resolve();
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain("rustc was not found");
  });
});

async function installFakeRustc(): Promise<void> {
  const rustc = join(fakeRustcDirectory, "rustc");
  await writeFile(rustc, FAKE_RUSTC);
  await chmod(rustc, EXECUTABLE_MODE);
}

function resolve(argv: string[] = [], extraPathEntry?: string) {
  const env: Record<string, string> = { HOME: emptyHome };
  if (extraPathEntry) env.PATH = [extraPathEntry, process.env.PATH ?? ""].join(PATH_SEPARATOR);
  return runBunScript([resolveScript, ...argv], { cwd: workDirectory(), env });
}
