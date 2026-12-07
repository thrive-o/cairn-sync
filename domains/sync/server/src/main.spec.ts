import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  EXECUTABLE_MODE,
  spawnBunScript,
  useTempDirectory,
} from "@proton-drive-unofficial/test-support";
import {
  ConfigEnv,
  STOP_COMMAND,
  SUCCESS_EXIT_CODE,
  SYNC_NOW_COMMAND,
  SyncEventType,
} from "./constants";

const MAIN = join(import.meta.dir, "main.ts");
const EMPTY_LISTING_CLI = `#!/bin/sh\necho '[]'\n`;
const REMOTE_FOLDER = "/my-files/Sync";
const POLL_INTERVAL_MS = "60000";
const DEBOUNCE_MS = "50";
const NEW_LINE = "\n";
const LOCAL_DIRECTORY = "local";
const STATE_FILE = "state.json";
const FAKE_CLI = "fake-proton-drive";
const FIRST_CYCLE_EVENT_COUNT = 2;

type Engine = ReturnType<typeof spawnBunScript>;

const workspace = useTempDirectory("sync-main");
let cliPath: string;
let runningEngines: Engine[];

describe("sync engine process", () => {
  beforeEach(async () => {
    runningEngines = [];
    await mkdir(join(workspace(), LOCAL_DIRECTORY));
    cliPath = join(workspace(), FAKE_CLI);
    await writeFile(cliPath, EMPTY_LISTING_CLI);
    await chmod(cliPath, EXECUTABLE_MODE);
  });

  afterEach(() => {
    for (const engine of runningEngines) engine.kill();
  });

  test("runs a first cycle at start and prints its events as JSON lines", async () => {
    const engine = startEngine(engineEnv());
    expect(await eventReader(engine)(FIRST_CYCLE_EVENT_COUNT)).toEqual([
      SyncEventType.CycleStarted,
      SyncEventType.CycleCompleted,
    ]);
  });

  test("runs another cycle when told to sync now", async () => {
    const engine = startEngine(engineEnv());
    const read = eventReader(engine);
    await read(FIRST_CYCLE_EVENT_COUNT);
    sendCommand(engine, SYNC_NOW_COMMAND);
    expect(await read(1)).toEqual([SyncEventType.CycleStarted]);
  });

  test("exits cleanly when told to stop", async () => {
    const engine = startEngine(engineEnv());
    await eventReader(engine)(FIRST_CYCLE_EVENT_COUNT);
    sendCommand(engine, STOP_COMMAND);
    expect(await engine.exited).toBe(SUCCESS_EXIT_CODE);
  });

  test("fails and names the variable when the configuration is incomplete", async () => {
    const engine = startEngine(engineEnvWithout(ConfigEnv.LocalFolder));
    expect(await engine.exited).not.toBe(SUCCESS_EXIT_CODE);
    expect(await new Response(engine.stderr).text()).toContain(ConfigEnv.LocalFolder);
  });
});

function startEngine(env: Record<string, string>): Engine {
  const engine = spawnBunScript([MAIN], { env });
  runningEngines.push(engine);
  return engine;
}

function engineEnv(): Record<string, string> {
  return {
    [ConfigEnv.LocalFolder]: join(workspace(), LOCAL_DIRECTORY),
    [ConfigEnv.RemoteFolder]: REMOTE_FOLDER,
    [ConfigEnv.StateFile]: join(workspace(), STATE_FILE),
    [ConfigEnv.CliPath]: cliPath,
    [ConfigEnv.PollIntervalMs]: POLL_INTERVAL_MS,
    [ConfigEnv.DebounceMs]: DEBOUNCE_MS,
  };
}

function engineEnvWithout(omitted: ConfigEnv): Record<string, string> {
  return Object.fromEntries(Object.entries(engineEnv()).filter(([name]) => name !== omitted));
}

function sendCommand(engine: Engine, command: string): void {
  engine.stdin.write(`${command}${NEW_LINE}`);
  engine.stdin.flush();
}

function eventReader(engine: Engine) {
  const reader = engine.stdout.getReader();
  const decoder = new TextDecoder();
  const queued: string[] = [];
  let buffered = "";
  return async (expectedCount: number): Promise<string[]> => {
    while (queued.length < expectedCount) {
      const { value, done } = await reader.read();
      if (done) break;
      buffered += decoder.decode(value);
      const lines = buffered.split(NEW_LINE);
      buffered = lines.pop() ?? "";
      queued.push(...lines.map((line) => JSON.parse(line).type));
    }
    return queued.splice(0, expectedCount);
  };
}
