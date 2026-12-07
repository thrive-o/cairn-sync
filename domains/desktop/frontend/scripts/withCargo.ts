import { homedir } from "node:os";
import { join } from "node:path";

const CARGO_BIN_SEGMENTS = [".cargo", "bin"];
const FIRST_COMMAND_ARGUMENT = 2;

async function main(): Promise<number> {
  const command = process.argv.slice(FIRST_COMMAND_ARGUMENT);
  const cargoBin = join(homedir(), ...CARGO_BIN_SEGMENTS);
  const child = Bun.spawn(command, {
    env: { ...process.env, PATH: `${cargoBin}:${process.env.PATH ?? ""}` },
    stdout: "inherit",
    stderr: "inherit",
  });
  return child.exited;
}

process.exit(await main());
