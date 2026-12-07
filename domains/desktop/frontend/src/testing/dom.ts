import { afterAll, beforeAll } from "bun:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

const SCRIPT_TAGS = /<script[\s\S]*?<\/script>/g;
const HTML_ENCODING = "utf8";
let importCounter = 0;

export function useDom(): void {
  beforeAll(() => GlobalRegistrator.register());
  afterAll(() => GlobalRegistrator.unregister());
}

export function showPage(htmlUrl: URL): void {
  document.documentElement.innerHTML = readFileSync(htmlUrl, HTML_ENCODING).replace(
    SCRIPT_TAGS,
    "",
  );
}

export function freshImport(moduleUrl: URL): Promise<unknown> {
  importCounter += 1;
  return import(`${fileURLToPath(moduleUrl)}?run=${importCounter}`);
}
