import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const SYNC_SERVER_DIRECTORY = "../../sync/server";
const SYNC_BUNDLE_NAME = "sync.js";
const SYNC_BUILD_OUTPUT = join(SYNC_SERVER_DIRECTORY, "dist", SYNC_BUNDLE_NAME);
const RESOURCE_DIRECTORY = join("src-tauri", "resources");

await main();

async function main(): Promise<void> {
  await buildSyncServer();
  await mkdir(RESOURCE_DIRECTORY, { recursive: true });
  const destination = join(RESOURCE_DIRECTORY, SYNC_BUNDLE_NAME);
  await copyFile(SYNC_BUILD_OUTPUT, destination);
  console.log(`Installed ${destination}`);
}

async function buildSyncServer(): Promise<void> {
  const build = Bun.spawn(["bun", "run", "build"], {
    cwd: SYNC_SERVER_DIRECTORY,
    stdout: "inherit",
    stderr: "inherit",
  });
  if ((await build.exited) !== 0) throw new Error("Building the sync server failed");
}
