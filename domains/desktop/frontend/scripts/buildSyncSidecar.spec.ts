import { beforeEach, describe, expect, test } from "bun:test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runBunScript, useTempDirectory } from "@proton-drive-unofficial/test-support";

const SCRIPT = join(import.meta.dir, "buildSyncSidecar.ts");
const BUNDLE_CONTENT = "// bundled sync engine";
const INSTALLED_MESSAGE = "Installed";
const SYNC_SERVER_SEGMENTS = ["domains", "sync", "server"];
const FRONTEND_SEGMENTS = ["domains", "desktop", "frontend"];
const RESOURCE_SEGMENTS = ["src-tauri", "resources", "sync.js"];

const workspace = useTempDirectory("build-sidecar");
let frontend: string;

describe("buildSyncSidecar", () => {
  beforeEach(async () => {
    frontend = join(workspace(), ...FRONTEND_SEGMENTS);
    await mkdir(frontend, { recursive: true });
  });

  test("builds the sync server and installs the bundle as a Tauri resource", async () => {
    await writeSyncServer(`mkdir -p dist && echo '${BUNDLE_CONTENT}' > dist/sync.js`);
    const result = await buildSidecar();
    expect(result.exitCode).toBe(0);
    expect(await readFile(installedBundle(), "utf8")).toContain(BUNDLE_CONTENT);
    expect(result.stdout).toContain(INSTALLED_MESSAGE);
  });

  test("fails and installs nothing when the build fails", async () => {
    await writeSyncServer("exit 1");
    const result = await buildSidecar();
    expect(result.exitCode).not.toBe(0);
    expect(await Bun.file(installedBundle()).exists()).toBe(false);
  });
});

async function writeSyncServer(buildCommand: string): Promise<void> {
  const server = join(workspace(), ...SYNC_SERVER_SEGMENTS);
  await mkdir(server, { recursive: true });
  const manifest = { name: "fake-sync-server", scripts: { build: buildCommand } };
  await writeFile(join(server, "package.json"), JSON.stringify(manifest));
}

function buildSidecar() {
  return runBunScript([SCRIPT], { cwd: frontend, env: { HOME: workspace() } });
}

function installedBundle(): string {
  return join(frontend, ...RESOURCE_SEGMENTS);
}
