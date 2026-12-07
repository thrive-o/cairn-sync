import { describe, expect, test } from "bun:test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runBunScript, useTempDirectory } from "@proton-drive-unofficial/test-support";

const SCRIPT = join(import.meta.dir, "buildUi.ts");
const PAGES = ["settings", "sidebar", "header"];
const VALID_CODE = "export const ok = 1;";
const BROKEN_CODE = "const = ;";
const STYLESHEET = "body{}";

const project = useTempDirectory("build-ui");

describe("buildUi", () => {
  test("bundles every page and copies its html and css next to it", async () => {
    for (const page of PAGES) await writePage(page, `document.title = "${page}";`);
    const result = await runBunScript([SCRIPT], { cwd: project() });
    expect(result.exitCode).toBe(0);
    for (const page of PAGES) {
      expect(await readBuilt(page, "js")).toContain(page);
      expect(await readBuilt(page, "html")).toBe(`<h1>${page}</h1>`);
      expect(await readBuilt(page, "css")).toBe(STYLESHEET);
    }
  });

  test("fails when a page does not compile", async () => {
    for (const page of PAGES) await writePage(page, VALID_CODE);
    await writePage("header", BROKEN_CODE);
    const result = await runBunScript([SCRIPT], { cwd: project() });
    expect(result.exitCode).not.toBe(0);
  });
});

async function writePage(page: string, code: string): Promise<void> {
  const directory = join(project(), "src", page);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, `${page}.ts`), code);
  await writeFile(join(directory, `${page}.html`), `<h1>${page}</h1>`);
  await writeFile(join(directory, `${page}.css`), STYLESHEET);
}

function readBuilt(page: string, extension: string): Promise<string> {
  return readFile(join(project(), "dist", page, `${page}.${extension}`), "utf8");
}
