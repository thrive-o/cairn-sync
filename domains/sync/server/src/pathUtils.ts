import { posix } from "node:path";
import {
  CONFLICT_LABEL,
  CURRENT_FOLDER,
  TIMESTAMP_REPLACEMENT,
  TIMESTAMP_UNSAFE_CHARACTERS,
} from "./constants";

export function toRemotePath(remoteRoot: string, relativePath: string): string {
  return posix.join(remoteRoot, relativePath);
}

export function parentOf(relativePath: string): string {
  const parent = posix.dirname(relativePath);
  return parent === CURRENT_FOLDER ? "" : parent;
}

export function ancestorsOf(relativePath: string): string[] {
  const segments = parentOf(relativePath).split(posix.sep).filter(Boolean);
  return segments.map((_, index) => segments.slice(0, index + 1).join(posix.sep));
}

export function conflictCopyPath(relativePath: string, timestamp: Date): string {
  const extension = posix.extname(relativePath);
  const stem = relativePath.slice(0, relativePath.length - extension.length);
  const stamp = timestamp.toISOString().replace(TIMESTAMP_UNSAFE_CHARACTERS, TIMESTAMP_REPLACEMENT);
  return `${stem} (${CONFLICT_LABEL} ${stamp})${extension}`;
}
