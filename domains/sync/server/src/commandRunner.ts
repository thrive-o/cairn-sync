import { CLI_BINARY, RUNTIME_MODE_ENV } from "./constants";

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export type CommandRunner = (args: string[]) => Promise<CommandResult>;

export function createBinaryRunner(binary: string = CLI_BINARY): CommandRunner {
  return async (args) => {
    const process = Bun.spawn([binary, ...args], {
      env: cleanEnvironment(),
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(process.stdout).text(),
      new Response(process.stderr).text(),
      process.exited,
    ]);
    return { exitCode, stdout, stderr };
  };
}

export function cleanEnvironment(
  environment: Record<string, string | undefined> = Bun.env,
): Record<string, string | undefined> {
  const { [RUNTIME_MODE_ENV]: _runtimeMode, ...rest } = environment;
  return rest;
}
