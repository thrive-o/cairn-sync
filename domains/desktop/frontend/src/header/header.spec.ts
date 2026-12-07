import { describe, expect, test } from "bun:test";
import { AppEvent, Command, element, type HistoryState } from "../shared/backend";
import { CLICK_EVENT } from "../shared/domEvents";
import { SVG_TAG } from "../shared/icons";
import { useDom } from "../testing/dom";
import { fakeTauri, settle } from "../testing/fakeTauri";
import { openPage } from "../testing/openPage";
import { HeaderElementId } from "./elementIds";

const PAGE = {
  html: new URL("./header.html", import.meta.url),
  module: new URL("./header.ts", import.meta.url),
};
const NO_HISTORY: HistoryState = { canGoBack: false, canGoForward: false, hasHistory: false };
const MIDDLE_OF_HISTORY: HistoryState = { canGoBack: true, canGoForward: true, hasHistory: true };
const BACK_ONLY: HistoryState = { canGoBack: true, canGoForward: false, hasHistory: true };
const FILES_PAGE = { url: "https://drive.proton.me", appId: "drive", title: "My files" };
const MAIL_PAGE = { url: "https://mail.proton.me", appId: "mail", title: "Inbox" };
const BUTTON_AREA = { left: 12, bottom: 34 };
const CONTROLS = [HeaderElementId.Back, HeaderElementId.Forward, HeaderElementId.HistoryMenu];

useDom();

describe("header page", () => {
  test("shows the current page title and icons on the buttons", async () => {
    await openHeader();
    expect(element(HeaderElementId.Title).textContent).toBe(FILES_PAGE.title);
    for (const id of CONTROLS) expect(element(id).innerHTML).toContain(SVG_TAG);
  });

  test("disables every control when there is no history", async () => {
    await openHeader(NO_HISTORY);
    expect(disabledControls()).toEqual([true, true, true]);
  });

  test("enables the controls the history allows", async () => {
    await openHeader(BACK_ONLY);
    expect(disabledControls()).toEqual([false, true, false]);
  });

  test("clicking back and forward calls the matching commands", async () => {
    await openHeader(MIDDLE_OF_HISTORY);
    element(HeaderElementId.Back).click();
    element(HeaderElementId.Forward).click();
    expect(fakeTauri.invocationsOf(Command.GoBack)).toHaveLength(1);
    expect(fakeTauri.invocationsOf(Command.GoForward)).toHaveLength(1);
  });

  test("clicking the history menu asks for it below the back and forward area", async () => {
    await openHeader(BACK_ONLY, BUTTON_AREA);
    element(HeaderElementId.HistoryMenu).dispatchEvent(new Event(CLICK_EVENT));
    await settle();
    expect(fakeTauri.invocationsOf(Command.ShowHistoryMenu)[0]?.args).toEqual({
      x: BUTTON_AREA.left,
      y: BUTTON_AREA.bottom,
    });
  });

  test("updates the title when the content navigates", async () => {
    await openHeader();
    fakeTauri.emit(AppEvent.Navigated, MAIL_PAGE);
    expect(element(HeaderElementId.Title).textContent).toBe(MAIL_PAGE.title);
  });

  test("updates the controls when the history changes", async () => {
    await openHeader();
    fakeTauri.emit(AppEvent.History, MIDDLE_OF_HISTORY);
    expect(disabledControls()).toEqual([false, false, false]);
  });
});

function openHeader(
  history: HistoryState = NO_HISTORY,
  buttonArea: { left: number; bottom: number } | null = null,
): Promise<void> {
  return openPage(
    PAGE,
    { [Command.CurrentNavigation]: FILES_PAGE, [Command.CurrentHistory]: history },
    () => stubButtonArea(buttonArea),
  );
}

function stubButtonArea(buttonArea: { left: number; bottom: number } | null): void {
  if (!buttonArea) return;
  const area = element(HeaderElementId.Back).parentElement as HTMLElement;
  area.getBoundingClientRect = () => buttonArea as DOMRect;
}

function disabledControls(): boolean[] {
  return CONTROLS.map((id) => element<HTMLButtonElement>(id).disabled);
}
