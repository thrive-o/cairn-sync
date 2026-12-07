import { describe, expect, test } from "bun:test";
import { SyncEventType } from "@proton-drive-unofficial/sync-protocol";
import { describeEvent, parseSyncEvent } from "./syncEvents";

describe("parseSyncEvent", () => {
  test("parses an engine event line", () => {
    expect(parseSyncEvent(JSON.stringify({ type: SyncEventType.CycleStarted }))).toEqual({
      type: SyncEventType.CycleStarted,
    });
  });

  test("returns null for lines that are not engine events", () => {
    expect(parseSyncEvent("plain log")).toBeNull();
    expect(parseSyncEvent('{"other":1}')).toBeNull();
  });
});

describe("describeEvent", () => {
  test("reports an idle cycle as up to date", () => {
    expect(describeEvent({ type: SyncEventType.CycleCompleted, counts: {} })).toBe("Up to date");
  });

  test("summarizes applied actions by type", () => {
    expect(
      describeEvent({ type: SyncEventType.CycleCompleted, counts: { upload: 2, download: 1 } }),
    ).toBe("2 upload, 1 download");
  });

  test("explains that Proton Docs and Sheets are skipped", () => {
    expect(describeEvent({ type: SyncEventType.CycleCompleted, counts: { unsupported: 2 } })).toBe(
      "2 skipped (Proton Docs and Sheets cannot be synced)",
    );
  });

  test("announces a started cycle", () => {
    expect(describeEvent({ type: SyncEventType.CycleStarted })).toBe("Syncing...");
  });

  test("names the action and path that was applied", () => {
    const action = { type: "upload", path: "docs/a.txt" };
    expect(describeEvent({ type: SyncEventType.ActionApplied, action })).toBe("upload: docs/a.txt");
  });

  test("explains which action failed and why", () => {
    const action = { type: "download", path: "b.txt" };
    expect(describeEvent({ type: SyncEventType.ActionFailed, action, message: "offline" })).toBe(
      "Failed download b.txt: offline",
    );
  });

  test("reports a failed cycle with its message", () => {
    expect(describeEvent({ type: SyncEventType.CycleFailed, message: "not logged in" })).toBe(
      "Sync failed: not logged in",
    );
  });

  test("shows an unknown event type as is", () => {
    expect(describeEvent({ type: "something-new" })).toBe("something-new");
  });
});
