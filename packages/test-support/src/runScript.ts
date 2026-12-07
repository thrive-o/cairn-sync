import { dirname } from "node:path";

export const EXECUTABLE_MODE = 0o755;
export const SYSTEM_PATH = "/usr/bin:/bin";
const PATH_SEPARATOR = ":";

export interface ScriptResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface ScriptOptions {
  cwd?: string;
  env?: Record<string, string>;
}

export async function runBunScript(
  args: string[],
  options: ScriptOptions = {},
): Promise<ScriptResult> {
  const child = spawnBunScript(args, options);
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { exitCode, stdout, stderr };
}

export function spawnBunScript(args: string[], { cwd, env = {} }: ScriptOptions = {}) {
  return Bun.spawn([process.execPath, ...args], {
    cwd,
    env: { PATH: [dirname(process.execPath), SYSTEM_PATH].join(PATH_SEPARATOR), ...env },
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
}
