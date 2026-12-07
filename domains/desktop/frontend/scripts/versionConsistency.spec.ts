import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const REPOSITORY_ROOT = join(import.meta.dir, "../../../..");
const FRONTEND_ROOT = join(import.meta.dir, "..");
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const CARGO_VERSION_PATTERN = /^version\s*=\s*"([^"]+)"/m;

describe("application version", () => {
  test("is a semantic version", () => {
    expect(packageVersion()).toMatch(SEMVER_PATTERN);
  });

  test("is the same in package.json, tauri.conf.json and Cargo.toml", () => {
    expect(tauriVersion()).toBe(packageVersion());
    expect(cargoVersion()).toBe(packageVersion());
  });
});

function packageVersion(): string {
  return readJson(join(REPOSITORY_ROOT, "package.json")).version;
}

function tauriVersion(): string {
  return readJson(join(FRONTEND_ROOT, "src-tauri/tauri.conf.json")).version;
}

function cargoVersion(): string | undefined {
  const manifest = readFileSync(join(FRONTEND_ROOT, "src-tauri/Cargo.toml"), "utf8");
  return CARGO_VERSION_PATTERN.exec(manifest)?.[1];
}

function readJson(path: string): { version: string } {
  return JSON.parse(readFileSync(path, "utf8"));
}
