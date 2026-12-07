import { homedir } from "node:os";
import { join } from "node:path";
import { parseHostTriple } from "./cliDownload";

const TARGET_ARGUMENT_PREFIX = "--target=";
const RUSTC_COMMAND = "rustc";
const RUSTC_VERSION_FLAG = "-vV";
const CARGO_BIN_SEGMENTS = [".cargo", "bin", RUSTC_COMMAND];
const RUSTC_MISSING_HINT =
  "rustc was not found. Install Rust from https://rustup.rs, then run `source ~/.cargo/env` " +
  "or open a new terminal. You can also pass --target=<triple>.";

export async function resolveTargetTriple(): Promise<string> {
  const argument = process.argv.find((entry) => entry.startsWith(TARGET_ARGUMENT_PREFIX));
  if (argument) return argument.slice(TARGET_ARGUMENT_PREFIX.length);
  return parseHostTriple(await readRustcVersion());
}

async function readRustcVersion(): Promise<string> {
  const candidates = [RUSTC_COMMAND, join(homedir(), ...CARGO_BIN_SEGMENTS)];
  for (const candidate of candidates) {
    const output = await tryRustc(candidate);
    if (output !== null) return output;
  }
  throw new Error(RUSTC_MISSING_HINT);
}

async function tryRustc(executable: string): Promise<string | null> {
  try {
    const process = Bun.spawn([executable, RUSTC_VERSION_FLAG], { stdout: "pipe" });
    return await new Response(process.stdout).text();
  } catch {
    return null;
  }
}
