import { describe, expect, test } from "bun:test";
import { SyncScheduler } from "./syncScheduler";

const LONG_INTERVAL_MS = 60_000;
const SHORT_DEBOUNCE_MS = 5;
const WAIT_MS = 40;
const CYCLE_DURATION_MS = 10;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("SyncScheduler", () => {
  test("never runs two cycles at the same time and reruns once after overlapping requests", async () => {
    let active = 0;
    let maxActive = 0;
    let runs = 0;
    const scheduler = new SyncScheduler({
      pollIntervalMs: LONG_INTERVAL_MS,
      debounceMs: SHORT_DEBOUNCE_MS,
      runCycle: async () => {
        runs += 1;
        active += 1;
        maxActive = Math.max(maxActive, active);
        await wait(CYCLE_DURATION_MS);
        active -= 1;
      },
    });
    await Promise.all([scheduler.requestNow(), scheduler.requestNow(), scheduler.requestNow()]);
    expect(maxActive).toBe(1);
    expect(runs).toBe(2);
  });

  test("debounces bursts of local changes into a single cycle", async () => {
    let runs = 0;
    const scheduler = new SyncScheduler({
      pollIntervalMs: LONG_INTERVAL_MS,
      debounceMs: SHORT_DEBOUNCE_MS,
      runCycle: async () => {
        runs += 1;
      },
    });
    scheduler.notifyLocalChange();
    scheduler.notifyLocalChange();
    scheduler.notifyLocalChange();
    await wait(WAIT_MS);
    scheduler.stop();
    expect(runs).toBe(1);
  });

  test("keeps scheduling after a failed cycle", async () => {
    let runs = 0;
    const scheduler = new SyncScheduler({
      pollIntervalMs: LONG_INTERVAL_MS,
      debounceMs: SHORT_DEBOUNCE_MS,
      runCycle: async () => {
        runs += 1;
        throw new Error("boom");
      },
    });
    await scheduler.requestNow();
    await scheduler.requestNow();
    expect(runs).toBe(2);
  });
});
