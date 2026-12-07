import { describe, expect, test } from "bun:test";
import { SyncEventType } from "@proton-drive-unofficial/sync-protocol";
import { AppEvent, AuthState, Command, element } from "../shared/backend";
import { SUBMIT_EVENT } from "../shared/domEvents";
import { useDom } from "../testing/dom";
import { fakeTauri, settle } from "../testing/fakeTauri";
import { openPage } from "../testing/openPage";
import { SettingsElementId } from "./elementIds";

const PAGE = {
  html: new URL("./settings.html", import.meta.url),
  module: new URL("./settings.ts", import.meta.url),
};
const MAX_LOG_LINES = 50;
const EXTRA_LOG_LINES = 5;
const STORED_SETTINGS = { localFolder: "/home/me/Drive", remoteFolder: "/my-files/Sync" };
const FOLDER_PICKER_OPTIONS = { directory: true, title: "Choose the folder to sync" };

useDom();

describe("settings page", () => {
  test("fills the form with the stored settings", async () => {
    await openSettings();
    expect(field(SettingsElementId.LocalFolder).value).toBe(STORED_SETTINGS.localFolder);
    expect(field(SettingsElementId.RemoteFolder).value).toBe(STORED_SETTINGS.remoteFolder);
  });

  test("submitting saves the trimmed folders", async () => {
    await openSettings();
    field(SettingsElementId.LocalFolder).value = "  /data/drive  ";
    field(SettingsElementId.RemoteFolder).value = " /my-files/Other ";
    submitForm();
    expect(fakeTauri.invocationsOf(Command.SaveSettings)[0]?.args).toEqual({
      settings: { localFolder: "/data/drive", remoteFolder: "/my-files/Other" },
    });
  });

  test("submitting does not reload the page", async () => {
    await openSettings();
    expect(submitForm().defaultPrevented).toBe(true);
  });

  test("shows the error when saving fails", async () => {
    await openSettings();
    fakeTauri.respondWith(Command.SaveSettings, () => Promise.reject("disk full"));
    submitForm();
    await settle();
    expect(status()).toBe("disk full");
  });

  test.each([
    [SettingsElementId.SyncNow, Command.SyncNow],
    [SettingsElementId.StopSync, Command.StopSync],
    [SettingsElementId.ConnectAccount, Command.ConnectAccount],
  ])("clicking %s calls %s", async (id, command) => {
    await openSettings();
    element(id).click();
    expect(fakeTauri.invocationsOf(command)).toHaveLength(1);
  });

  test("shows the error when a command fails", async () => {
    await openSettings();
    fakeTauri.respondWith(Command.SyncNow, () => Promise.reject("not logged in"));
    element(SettingsElementId.SyncNow).click();
    await settle();
    expect(status()).toBe("not logged in");
  });

  test("picking a folder fills the local folder field", async () => {
    await openSettings();
    fakeTauri.chooseFolder("/mnt/photos");
    element(SettingsElementId.PickFolder).click();
    await settle();
    expect(field(SettingsElementId.LocalFolder).value).toBe("/mnt/photos");
    expect(fakeTauri.lastDialogOptions).toEqual(FOLDER_PICKER_OPTIONS);
  });

  test("cancelling the folder picker keeps the current folder", async () => {
    await openSettings();
    fakeTauri.chooseFolder(null);
    element(SettingsElementId.PickFolder).click();
    await settle();
    expect(field(SettingsElementId.LocalFolder).value).toBe(STORED_SETTINGS.localFolder);
  });

  test("a sync event updates the status and the log", async () => {
    await openSettings();
    fakeTauri.emit(AppEvent.Sync, JSON.stringify({ type: SyncEventType.CycleStarted }));
    expect(status()).toBe("Syncing...");
    expect(logLines()).toEqual(["Syncing..."]);
  });

  test("an unparsable sync line goes to the log only", async () => {
    await openSettings();
    fakeTauri.emit(AppEvent.Sync, "plain text");
    expect(status()).toBe("Idle");
    expect(logLines()).toEqual(["plain text"]);
  });

  test("log lines are newest first and capped", async () => {
    await openSettings();
    const total = MAX_LOG_LINES + EXTRA_LOG_LINES;
    for (let line = 0; line < total; line += 1) fakeTauri.emit(AppEvent.Log, `line ${line}`);
    expect(logLines()).toHaveLength(MAX_LOG_LINES);
    expect(logLines()[0]).toBe(`line ${total - 1}`);
  });

  test("shows that the sync stopped", async () => {
    await openSettings();
    fakeTauri.emit(AppEvent.Stopped);
    expect(status()).toBe("Sync stopped");
  });

  test.each([
    [AuthState.Waiting, "Approve the sign-in in the window that opened"],
    [AuthState.Connected, "Account connected"],
    [AuthState.Failed, "Sign-in was not completed. Choose Connect account to try again"],
  ])("shows the %s authentication state", async (state, text) => {
    await openSettings();
    fakeTauri.emit(AppEvent.Auth, state);
    expect(status()).toBe(text);
  });
});

function openSettings(): Promise<void> {
  return openPage(PAGE, { [Command.GetSettings]: STORED_SETTINGS });
}

function field(id: SettingsElementId): HTMLInputElement {
  return element<HTMLInputElement>(id);
}

function submitForm(): Event {
  const submit = new Event(SUBMIT_EVENT, { cancelable: true });
  element(SettingsElementId.Form).dispatchEvent(submit);
  return submit;
}

function status(): string | null {
  return element(SettingsElementId.Status).textContent;
}

function logLines(): string[] {
  return [...element(SettingsElementId.Log).querySelectorAll("li")].map(
    (item) => item.textContent ?? "",
  );
}
