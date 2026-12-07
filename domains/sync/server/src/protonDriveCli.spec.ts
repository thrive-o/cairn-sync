import { describe, expect, test } from "bun:test";
import type { CommandResult, CommandRunner } from "./commandRunner";
import { DownloadFileConflictStrategy, UploadFileConflictStrategy } from "./constants";
import { CliCommandError, ProtonDriveCli } from "./protonDriveCli";

const ok = (stdout = "[]"): CommandResult => ({ exitCode: 0, stdout, stderr: "" });

const MODIFIED_AT = "2026-01-01T00:00:00.000Z";
const listedFolder = (name: string) => ({
  name: { ok: true, value: name },
  type: "folder",
  modificationTime: MODIFIED_AT,
});
const listedFile = (name: string) => ({
  name: { ok: true, value: name },
  type: "file",
  modificationTime: MODIFIED_AT,
  activeRevision: { claimedSize: 1, claimedDigests: { sha1: "abc" } },
});

function recordingRunner(responses: Record<string, CommandResult> = {}) {
  const calls: string[][] = [];
  const runner: CommandRunner = async (args) => {
    calls.push(args);
    return responses[args.join(" ")] ?? ok();
  };
  return { calls, runner };
}

describe("ProtonDriveCli", () => {
  test("lists folders recursively and returns relative paths", async () => {
    const { runner, calls } = recordingRunner({
      "filesystem list --json /root": ok(
        JSON.stringify([listedFolder("docs"), listedFile("a.txt")]),
      ),
      "filesystem list --json /root/docs": ok(JSON.stringify([listedFile("b.txt")])),
    });
    const tree = await new ProtonDriveCli(runner).listRecursive("/root");
    expect(tree.folders).toEqual(["docs"]);
    expect(tree.files.map((file) => file.path).sort()).toEqual(["a.txt", "docs/b.txt"]);
    expect(calls).toHaveLength(2);
  });

  test("uploads with a new-revision strategy so remote history is kept", async () => {
    const { runner, calls } = recordingRunner();
    await new ProtonDriveCli(runner).upload("/tmp/a.txt", "/root/docs");
    expect(calls[0]).toContain(UploadFileConflictStrategy.NewRevision);
    expect(calls[0]?.slice(-2)).toEqual(["/tmp/a.txt", "/root/docs"]);
  });

  test("downloads with the remove strategy to replace the stale local copy", async () => {
    const { runner, calls } = recordingRunner();
    await new ProtonDriveCli(runner).download("/root/a.txt", "/tmp");
    expect(calls[0]).toContain(DownloadFileConflictStrategy.Remove);
  });

  test("trashes instead of permanently deleting", async () => {
    const { runner, calls } = recordingRunner();
    await new ProtonDriveCli(runner).trash("/root/a.txt");
    expect(calls[0]?.slice(0, 2)).toEqual(["filesystem", "trash"]);
  });

  test("throws a CliCommandError carrying stderr when the command fails", async () => {
    const runner: CommandRunner = async () => ({
      exitCode: 1,
      stdout: "",
      stderr: "not logged in",
    });
    const promise = new ProtonDriveCli(runner).trash("/root/a.txt");
    await expect(promise).rejects.toBeInstanceOf(CliCommandError);
    await expect(promise).rejects.toThrow("not logged in");
  });
});

describe("ProtonDriveCli with Proton Docs", () => {
  test("reports documents as unsupported instead of files or failures", async () => {
    const document = { ...listedFile("notes"), mediaType: "application/vnd.proton.doc" };
    document.activeRevision = {} as typeof document.activeRevision;
    const { runner } = recordingRunner({
      "filesystem list --json /root": ok(JSON.stringify([document, listedFile("a.txt")])),
    });
    const tree = await new ProtonDriveCli(runner).listRecursive("/root");
    expect(tree.unsupported).toEqual(["notes"]);
    expect(tree.files.map((file) => file.path)).toEqual(["a.txt"]);
  });
});
