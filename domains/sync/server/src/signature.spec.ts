import { describe, expect, test } from "bun:test";
import { sameSignature } from "./signature";

const base = { size: 1, modifiedAtMs: 1000 };

describe("sameSignature", () => {
  test("is true when size, modification time and digest match", () => {
    expect(sameSignature({ ...base, digest: "a" }, { ...base, digest: "a" })).toBe(true);
  });

  test("is true when neither side has a digest", () => {
    expect(sameSignature(base, { ...base })).toBe(true);
  });

  test("is false when the size differs", () => {
    expect(sameSignature(base, { ...base, size: 2 })).toBe(false);
  });

  test("is false when the modification time differs", () => {
    expect(sameSignature(base, { ...base, modifiedAtMs: 2000 })).toBe(false);
  });

  test("is false when the digest differs", () => {
    expect(sameSignature({ ...base, digest: "a" }, { ...base, digest: "b" })).toBe(false);
  });
});
