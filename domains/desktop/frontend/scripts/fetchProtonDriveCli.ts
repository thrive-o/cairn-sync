import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import manifest from "../protonDriveCli.manifest.json";
import {
  checksumOf,
  EXECUTABLE_MODE,
  SIDECAR_DIRECTORY,
  selectBuild,
  sidecarFileName,
  verifyChecksum,
} from "./cliDownload";
import { resolveTargetTriple } from "./targetTriple";

const TEMP_SUFFIX = ".download";

await main();

async function main(): Promise<void> {
  const targetTriple = await resolveTargetTriple();
  const build = selectBuild(manifest, targetTriple);
  const destination = join(SIDECAR_DIRECTORY, sidecarFileName(targetTriple));

  if (await alreadyInstalled(destination, build.sha512)) {
    console.log(`Proton Drive CLI ${manifest.version} already present: ${destination}`);
    return;
  }
  console.log(`Downloading Proton Drive CLI ${manifest.version} for ${targetTriple}`);
  const content = await download(build.url);
  verifyChecksum(content, build.sha512);
  await install(destination, content);
  console.log(`Installed ${destination}`);
}

async function alreadyInstalled(destination: string, expectedChecksum: string): Promise<boolean> {
  try {
    return checksumOf(await readFile(destination)) === expectedChecksum;
  } catch {
    return false;
  }
}

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function install(destination: string, content: Uint8Array): Promise<void> {
  await mkdir(SIDECAR_DIRECTORY, { recursive: true });
  const temporaryPath = `${destination}${TEMP_SUFFIX}`;
  await writeFile(temporaryPath, content);
  await chmod(temporaryPath, EXECUTABLE_MODE);
  await rename(temporaryPath, destination);
}
