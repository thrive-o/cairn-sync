export const WAIT_TIMEOUT_MESSAGE = "Condition was not met in time";
const POLL_INTERVAL_MS = 5;
const DEFAULT_TIMEOUT_MS = 2000;

export function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function waitUntil(
  condition: () => boolean,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(WAIT_TIMEOUT_MESSAGE);
    await sleep(POLL_INTERVAL_MS);
  }
}
