import { describe, expect, test } from "bun:test";
import { ancestorsOf, conflictCopyPath, parentOf, toRemotePath } from "./pathUtils";

describe("pathUtils", () => {
  test("joins the remote root and a relative path", () => {
    expect(toRemotePath("/my-files/Sync", "a/b.txt")).toBe("/my-files/Sync/a/b.txt");
    expect(toRemotePath("/my-files/Sync", "")).toBe("/my-files/Sync");
  });

  test("returns an empty parent for top-level files", () => {
    expect(parentOf("a.txt")).toBe("");
    expect(parentOf("a/b.txt")).toBe("a");
  });

  test("lists ancestors from the outermost folder", () => {
    expect(ancestorsOf("a/b/c.txt")).toEqual(["a", "a/b"]);
    expect(ancestorsOf("c.txt")).toEqual([]);
  });

  test("keeps the extension on conflict copies", () => {
    const name = conflictCopyPath("docs/report.final.pdf", new Date("2026-01-02T03:04:05.678Z"));
    expect(name).toBe("docs/report.final (conflict 2026-01-02T03-04-05-678Z).pdf");
  });
});
