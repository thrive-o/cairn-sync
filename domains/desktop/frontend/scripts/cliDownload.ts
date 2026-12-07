import { createHash } from "node:crypto";

export const CHECKSUM_ALGORITHM = "sha512";
export const CHECKSUM_ENCODING = "hex";
export const SIDECAR_PREFIX = "proton-drive";
export const SIDECAR_DIRECTORY = "src-tauri/binaries";
export const EXECUTABLE_MODE = 0o755;
export const RUSTC_HOST_PREFIX = "host: ";

export interface CliBuild {
  url: string;
  sha512: string;
}

export interface CliManifest {
  version: string;
  builds: Record<string, CliBuild>;
}

export enum TargetTriple {
  LinuxX64 = "x86_64-unknown-linux-gnu",
  LinuxArm64 = "aarch64-unknown-linux-gnu",
  LinuxX64Musl = "x86_64-unknown-linux-musl",
  LinuxArm64Musl = "aarch64-unknown-linux-musl",
}

const BUILD_BY_TARGET: Record<string, string> = {
  [TargetTriple.LinuxX64]: "linux-x64",
  [TargetTriple.LinuxArm64]: "linux-arm64",
  [TargetTriple.LinuxX64Musl]: "linux-x64-musl",
  [TargetTriple.LinuxArm64Musl]: "linux-arm64-musl",
};

export class UnsupportedTargetError extends Error {}
export class ChecksumMismatchError extends Error {}

export function selectBuild(manifest: CliManifest, targetTriple: string): CliBuild {
  const key = BUILD_BY_TARGET[targetTriple];
  const build = key ? manifest.builds[key] : undefined;
  if (!build) throw new UnsupportedTargetError(`No Proton Drive CLI build for ${targetTriple}`);
  return build;
}

export function sidecarFileName(targetTriple: string): string {
  return `${SIDECAR_PREFIX}-${targetTriple}`;
}

export function checksumOf(content: Uint8Array): string {
  return createHash(CHECKSUM_ALGORITHM).update(content).digest(CHECKSUM_ENCODING);
}

export function verifyChecksum(content: Uint8Array, expected: string): void {
  const actual = checksumOf(content);
  if (actual !== expected.toLowerCase()) {
    throw new ChecksumMismatchError(`Expected ${expected} but downloaded ${actual}`);
  }
}

export function parseHostTriple(rustcVerboseOutput: string): string {
  const line = rustcVerboseOutput.split("\n").find((entry) => entry.startsWith(RUSTC_HOST_PREFIX));
  if (!line) throw new UnsupportedTargetError("rustc did not report a host target");
  return line.slice(RUSTC_HOST_PREFIX.length).trim();
}
