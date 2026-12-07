import { describe, expect, test } from "bun:test";
import { sleep, WAIT_TIMEOUT_MESSAGE, waitUntil } from "./waiting";

const SHORT_DELAY_MS = 20;
const SHORT_TIMEOUT_MS = 50;

describe("waitUntil", () => {
  test("returns as soon as the condition holds", async () => {
    let ready = false;
    setTimeout(() => {
      ready = true;
    }, SHORT_DELAY_MS);
    await waitUntil(() => ready);
    expect(ready).toBe(true);
  });

  test("fails when the condition is not met before the timeout", async () => {
    await expect(waitUntil(() => false, SHORT_TIMEOUT_MS)).rejects.toThrow(WAIT_TIMEOUT_MESSAGE);
  });
});

describe("sleep", () => {
  test("resolves after at least the requested time", async () => {
    const start = Date.now();
    await sleep(SHORT_DELAY_MS);
    expect(Date.now() - start).toBeGreaterThanOrEqual(SHORT_DELAY_MS - 1);
  });
});
