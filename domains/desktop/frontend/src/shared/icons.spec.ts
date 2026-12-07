import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IconName, iconFor } from "./icons";

const APPS_SOURCE = join(import.meta.dir, "../../src-tauri/src/apps.rs");
const PROTON_APP_IDS = [...readFileSync(APPS_SOURCE, "utf8").matchAll(/proton_app!\("(\w+)"/g)].map(
  (match) => match[1] as string,
);

describe("iconFor", () => {
  test("has a dedicated icon for every Proton app the shell lists", () => {
    const fallback = iconFor("not-an-app");
    for (const id of PROTON_APP_IDS) expect(iconFor(id)).not.toBe(fallback);
  });

  test("has icons for the navigation and settings buttons", () => {
    for (const name of Object.values(IconName)) expect(iconFor(name)).toContain("<svg");
  });

  test("falls back to a neutral icon for an unknown app", () => {
    expect(iconFor("not-an-app")).toContain("<circle");
  });

  test("draws with the current text color so it follows light and dark themes", () => {
    expect(iconFor("drive")).toContain('stroke="currentColor"');
  });
});
