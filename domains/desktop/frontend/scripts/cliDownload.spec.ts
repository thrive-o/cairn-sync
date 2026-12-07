import { describe, expect, test } from "bun:test";
import manifest from "../protonDriveCli.manifest.json";
import {
  ChecksumMismatchError,
  checksumOf,
  parseHostTriple,
  selectBuild,
  sidecarFileName,
  TargetTriple,
  UnsupportedTargetError,
  verifyChecksum,
} from "./cliDownload";

const SHA512_HEX_LENGTH = 128;

describe("pinned manifest", () => {
  test("every build points at the pinned version with a well-formed checksum", () => {
    for (const build of Object.values(manifest.builds)) {
      expect(build.url).toContain(`/${manifest.version}/`);
      expect(build.url.startsWith("https://proton.me/")).toBe(true);
      expect(build.sha512).toMatch(new RegExp(`^[0-9a-f]{${SHA512_HEX_LENGTH}}$`));
    }
  });
});

describe("selectBuild", () => {
  test("maps each supported Linux target to its build", () => {
    expect(selectBuild(manifest, TargetTriple.LinuxX64).url).toContain("/linux-x64/");
    expect(selectBuild(manifest, TargetTriple.LinuxArm64).url).toContain("/linux-arm64/");
    expect(selectBuild(manifest, TargetTriple.LinuxX64Musl).url).toContain("/linux-x64-musl/");
    expect(selectBuild(manifest, TargetTriple.LinuxArm64Musl).url).toContain("/linux-arm64-musl/");
  });

  test("rejects a target without a build", () => {
    expect(() => selectBuild(manifest, "x86_64-apple-darwin")).toThrow(UnsupportedTargetError);
  });
});

describe("checksums", () => {
  const content = new TextEncoder().encode("hello");

  test("accepts matching content, ignoring hex case", () => {
    expect(() => verifyChecksum(content, checksumOf(content).toUpperCase())).not.toThrow();
  });

  test("rejects tampered content", () => {
    expect(() => verifyChecksum(new TextEncoder().encode("hellO"), checksumOf(content))).toThrow(
      ChecksumMismatchError,
    );
  });
});

describe("target helpers", () => {
  test("names the sidecar after the target triple, as Tauri expects", () => {
    expect(sidecarFileName(TargetTriple.LinuxX64)).toBe("proton-drive-x86_64-unknown-linux-gnu");
  });

  test("reads the host triple from rustc -vV output", () => {
    const output = "rustc 1.100.1\nbinary: rustc\nhost: x86_64-unknown-linux-gnu\nrelease: 1.100.1";
    expect(parseHostTriple(output)).toBe("x86_64-unknown-linux-gnu");
  });

  test("fails when rustc reports no host", () => {
    expect(() => parseHostTriple("rustc 1.100.1")).toThrow(UnsupportedTargetError);
  });
});
