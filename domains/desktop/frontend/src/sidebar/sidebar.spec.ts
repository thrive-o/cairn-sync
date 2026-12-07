import { describe, expect, test } from "bun:test";
import { AppEvent, Command, element, SyncBadge } from "../shared/backend";
import { SVG_TAG } from "../shared/icons";
import { useDom } from "../testing/dom";
import { fakeTauri } from "../testing/fakeTauri";
import { openPage } from "../testing/openPage";
import { SidebarElementId } from "./elementIds";

const PAGE = {
  html: new URL("./sidebar.html", import.meta.url),
  module: new URL("./sidebar.ts", import.meta.url),
};
const DRIVE = {
  id: "drive",
  name: "Drive",
  url: "https://drive.proton.me",
  host: "drive.proton.me",
};
const MAIL = { id: "mail", name: "Mail", url: "https://mail.proton.me", host: "mail.proton.me" };
const APPS = [DRIVE, MAIL];
const ACTIVE_ATTRIBUTE = "data-active";
const STATE_ATTRIBUTE = "data-state";
const ARIA_LABEL_ATTRIBUTE = "aria-label";

useDom();

describe("sidebar page", () => {
  test("renders one accessible button with an icon per Proton app", async () => {
    await openSidebar();
    const buttons = appButtons();
    expect(buttons.map((entry) => entry.title)).toEqual([DRIVE.name, MAIL.name]);
    expect(buttons.map((entry) => entry.getAttribute(ARIA_LABEL_ATTRIBUTE))).toEqual([
      DRIVE.name,
      MAIL.name,
    ]);
    expect(buttons.every((entry) => entry.innerHTML.includes(SVG_TAG))).toBe(true);
  });

  test("marks only the app of the current page as active", async () => {
    await openSidebar(MAIL.id);
    expect(activeMarks()).toEqual(["false", "true"]);
  });

  test("marks no app as active when the page belongs to none", async () => {
    await openSidebar(null);
    expect(activeMarks()).toEqual(["false", "false"]);
  });

  test("moves the active mark when the content navigates", async () => {
    await openSidebar(DRIVE.id);
    fakeTauri.emit(AppEvent.Navigated, { url: "", appId: MAIL.id, title: "" });
    expect(activeMarks()).toEqual(["false", "true"]);
  });

  test("clicking an app navigates to it", async () => {
    await openSidebar();
    appButtons()[APPS.indexOf(MAIL)]?.click();
    expect(fakeTauri.invocationsOf(Command.NavigateToApp)[0]?.args).toEqual({ appId: MAIL.id });
  });

  test("clicking the settings button opens the settings window", async () => {
    await openSidebar();
    element(SidebarElementId.OpenSettings).click();
    expect(fakeTauri.invocationsOf(Command.OpenSettings)).toHaveLength(1);
  });

  test("shows the initial sync badge and follows its changes", async () => {
    await openSidebar(DRIVE.id, SyncBadge.Synced);
    expect(syncState()).toBe(SyncBadge.Synced);
    fakeTauri.emit(AppEvent.Badge, SyncBadge.Error);
    expect(syncState()).toBe(SyncBadge.Error);
  });
});

function openSidebar(
  activeAppId: string | null = DRIVE.id,
  badge: SyncBadge = SyncBadge.Idle,
): Promise<void> {
  return openPage(PAGE, {
    [Command.ListApps]: APPS,
    [Command.CurrentNavigation]: { url: "", appId: activeAppId, title: "" },
    [Command.SyncBadge]: badge,
  });
}

function appButtons(): HTMLButtonElement[] {
  return [...element(SidebarElementId.Apps).querySelectorAll("button")];
}

function activeMarks(): (string | null)[] {
  return appButtons().map((entry) => entry.getAttribute(ACTIVE_ATTRIBUTE));
}

function syncState(): string | null {
  return element(SidebarElementId.SyncDot).getAttribute(STATE_ATTRIBUTE);
}
