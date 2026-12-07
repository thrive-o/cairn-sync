import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AppEvent, Command, SyncBadge } from "./backend";

const RUST_SOURCE_DIRECTORY = join(import.meta.dir, "../../src-tauri/src");

describe("backend names shared with the Rust shell", () => {
  test("every command has a registered Rust handler", () => {
    const library = read("lib.rs");
    for (const command of Object.values(Command)) {
      expect(library).toContain(`commands::${command},`);
    }
  });

  test("every event name is emitted by Rust under the same spelling", () => {
    const constants = read("constants.rs");
    for (const event of Object.values(AppEvent)) {
      expect(constants).toContain(`"${event}"`);
    }
  });

  test("every badge state exists as a Rust badge variant", () => {
    const badges = read("sync_badge.rs").toLowerCase();
    for (const state of Object.values(SyncBadge)) {
      expect(badges).toContain(state);
    }
  });
});

function read(file: string): string {
  return readFileSync(join(RUST_SOURCE_DIRECTORY, file), "utf8");
}
