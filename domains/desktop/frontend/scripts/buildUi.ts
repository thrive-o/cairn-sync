import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

const SOURCE_DIRECTORY = "src";
const OUTPUT_DIRECTORY = "dist";
const PAGES = ["settings", "sidebar", "header"];
const STATIC_FILE_PATTERN = "**/*.{html,css}";

await main();

async function main(): Promise<void> {
  await bundlePages();
  await copyStaticFiles();
}

async function bundlePages(): Promise<void> {
  const result = await Bun.build({
    entrypoints: PAGES.map((page) => join(SOURCE_DIRECTORY, page, `${page}.ts`)),
    root: SOURCE_DIRECTORY,
    outdir: OUTPUT_DIRECTORY,
    target: "browser",
    minify: true,
  });
  if (!result.success) throw new Error(result.logs.join("\n"));
}

async function copyStaticFiles(): Promise<void> {
  const files = new Bun.Glob(STATIC_FILE_PATTERN).scan({ cwd: SOURCE_DIRECTORY });
  for await (const file of files) {
    const destination = join(OUTPUT_DIRECTORY, file);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(join(SOURCE_DIRECTORY, file), destination);
  }
}
