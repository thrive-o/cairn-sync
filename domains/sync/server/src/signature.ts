import type { FileSignature } from "./types";

export function sameSignature(left: FileSignature, right: FileSignature): boolean {
  return (
    left.size === right.size &&
    left.modifiedAtMs === right.modifiedAtMs &&
    left.digest === right.digest
  );
}
