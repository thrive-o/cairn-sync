import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CLI_BINARY,
  ConfigEnv,
  NOT_LOGGED_IN_MESSAGE,
  RUNTIME_MODE_ENV,
  STOP_COMMAND,
  SYNC_NOW_COMMAND,
  SyncEventType,
} from "./index";

const RUST_SOURCE_DIRECTORY = join(
  import.meta.dir,
  "../../../domains/desktop/frontend/src-tauri/src",
);
const ENV_NAMES_NOT_PASSED_BY_RUST = [ConfigEnv.PollIntervalMs, ConfigEnv.DebounceMs];

describe("sync protocol shared with the Rust desktop shell", () => {
  const constants = read("constants.rs");

  test("environment variables passed to the engine use the same names", () => {
    for (const name of Object.values(ConfigEnv).filter(
      (name) => !ENV_NAMES_NOT_PASSED_BY_RUST.includes(name),
    )) {
      expect(constants).toContain(quoted(name));
    }
  });

  test("the CLI binary name and runtime mode variable match", () => {
    expect(constants).toContain(quoted(CLI_BINARY));
    expect(constants).toContain(quoted(RUNTIME_MODE_ENV));
  });

  test("the CLI message that means the user is logged out matches", () => {
    expect(constants).toContain(quoted(NOT_LOGGED_IN_MESSAGE));
  });

  test("the stdin commands match", () => {
    expect(constants).toContain(`b"${STOP_COMMAND}\\n"`);
    expect(constants).toContain(`b"${SYNC_NOW_COMMAND}\\n"`);
  });

  test("the sync event types that drive the tray badge are spelled the same", () => {
    const badgeTracker = read("sync_badge.rs");
    const badgeEvents = Object.values(SyncEventType).filter(
      (type) => type !== SyncEventType.ActionApplied,
    );
    for (const type of badgeEvents) {
      expect(badgeTracker).toContain(quoted(type));
    }
  });
});

function read(file: string): string {
  return readFileSync(join(RUST_SOURCE_DIRECTORY, file), "utf8");
}

function quoted(value: string): string {
  return `"${value}"`;
}
