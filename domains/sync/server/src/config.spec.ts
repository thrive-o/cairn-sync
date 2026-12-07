import { describe, expect, test } from "bun:test";
import { loadConfig } from "./config";
import { DEFAULT_DEBOUNCE_MS, DEFAULT_POLL_INTERVAL_MS } from "./constants";

const base = {
  PDS_LOCAL_FOLDER: "/l",
  PDS_REMOTE_FOLDER: "/my-files/Sync",
  PDS_STATE_FILE: "/s.json",
};

describe("loadConfig", () => {
  test("applies defaults for the optional intervals", () => {
    const config = loadConfig(base);
    expect(config.pollIntervalMs).toBe(DEFAULT_POLL_INTERVAL_MS);
    expect(config.debounceMs).toBe(DEFAULT_DEBOUNCE_MS);
  });

  test("uses the CLI from the path unless a CLI path is given", () => {
    expect(loadConfig(base).cliPath).toBe("proton-drive");
    expect(loadConfig({ ...base, PDS_CLI_PATH: "/opt/proton-drive" }).cliPath).toBe(
      "/opt/proton-drive",
    );
  });

  test("reads overrides", () => {
    expect(loadConfig({ ...base, PDS_POLL_INTERVAL_MS: "500" }).pollIntervalMs).toBe(500);
  });

  test("fails when a required variable is missing", () => {
    expect(() => loadConfig({ ...base, PDS_LOCAL_FOLDER: undefined })).toThrow("PDS_LOCAL_FOLDER");
  });

  test("fails on a non-positive interval", () => {
    expect(() => loadConfig({ ...base, PDS_DEBOUNCE_MS: "0" })).toThrow("PDS_DEBOUNCE_MS");
  });
});
