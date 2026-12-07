import { watch } from "node:fs";
import { createInterface } from "node:readline";
import { createBinaryRunner } from "./commandRunner";
import { loadConfig } from "./config";
import { LINE_EVENT, STOP_COMMAND, SUCCESS_EXIT_CODE, SYNC_NOW_COMMAND } from "./constants";
import { ProtonDriveCli } from "./protonDriveCli";
import { FileStateStore } from "./stateStore";
import { SyncEngine } from "./syncEngine";
import { SyncScheduler } from "./syncScheduler";
import type { SyncEvent } from "./types";

main();

function main(): void {
  const config = loadConfig(process.env);
  const engine = new SyncEngine({
    localRoot: config.localFolder,
    remoteRoot: config.remoteFolder,
    cli: new ProtonDriveCli(createBinaryRunner(config.cliPath)),
    stateStore: new FileStateStore(config.stateFile),
    onEvent: printEvent,
  });
  const scheduler = new SyncScheduler({
    runCycle: () => engine.runCycle(),
    pollIntervalMs: config.pollIntervalMs,
    debounceMs: config.debounceMs,
  });

  const watcher = watch(config.localFolder, { recursive: true }, () =>
    scheduler.notifyLocalChange(),
  );
  const shutdown = () => {
    watcher.close();
    scheduler.stop();
    process.exit(SUCCESS_EXIT_CODE);
  };
  listenForCommands(scheduler, shutdown);
  scheduler.start();
}

function listenForCommands(scheduler: SyncScheduler, shutdown: () => void): void {
  createInterface({ input: process.stdin }).on(LINE_EVENT, (line) => {
    const command = line.trim();
    if (command === SYNC_NOW_COMMAND) void scheduler.requestNow();
    if (command === STOP_COMMAND) shutdown();
  });
}

function printEvent(event: SyncEvent): void {
  process.stdout.write(`${JSON.stringify(event)}\n`);
}
