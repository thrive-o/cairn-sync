import { open } from "@tauri-apps/plugin-dialog";
import {
  AppEvent,
  AuthState,
  Command,
  call,
  element,
  type Settings,
  subscribe,
} from "../shared/backend";
import { CLICK_EVENT, SUBMIT_EVENT } from "../shared/domEvents";
import { SettingsElementId } from "./elementIds";
import { describeEvent, parseSyncEvent } from "./syncEvents";

const MAX_LOG_LINES = 50;
const STOPPED_TEXT = "Sync stopped";
const AUTH_TEXT: Record<AuthState, string> = {
  [AuthState.Waiting]: "Approve the sign-in in the window that opened",
  [AuthState.Connected]: "Account connected",
  [AuthState.Failed]: "Sign-in was not completed. Choose Connect account to try again",
};
const FOLDER_PICKER_TITLE = "Choose the folder to sync";

const LOG_ITEM_TAG = "li";

const localFolderInput = element<HTMLInputElement>(SettingsElementId.LocalFolder);
const remoteFolderInput = element<HTMLInputElement>(SettingsElementId.RemoteFolder);
const statusText = element<HTMLElement>(SettingsElementId.Status);
const logList = element<HTMLElement>(SettingsElementId.Log);

void initialize();

async function initialize(): Promise<void> {
  const settings = await call<Settings>(Command.GetSettings);
  localFolderInput.value = settings.localFolder;
  remoteFolderInput.value = settings.remoteFolder;
  bindControls();
  await bindBackendEvents();
}

function bindControls(): void {
  element<HTMLFormElement>(SettingsElementId.Form).addEventListener(SUBMIT_EVENT, (event) => {
    event.preventDefault();
    void saveAndStart();
  });
  element(SettingsElementId.PickFolder).addEventListener(CLICK_EVENT, () => void pickFolder());
  bindCommand(SettingsElementId.SyncNow, Command.SyncNow);
  bindCommand(SettingsElementId.StopSync, Command.StopSync);
  bindCommand(SettingsElementId.ConnectAccount, Command.ConnectAccount);
}

function bindCommand(id: SettingsElementId, command: Command): void {
  element(id).addEventListener(CLICK_EVENT, () => void report(call(command)));
}

async function bindBackendEvents(): Promise<void> {
  await subscribe<string>(AppEvent.Sync, showSyncEvent);
  await subscribe<string>(AppEvent.Log, appendLog);
  await subscribe<void>(AppEvent.Stopped, () => setStatus(STOPPED_TEXT));
  await subscribe<AuthState>(AppEvent.Auth, (state) => setStatus(AUTH_TEXT[state]));
}

function saveAndStart(): Promise<void> {
  const settings: Settings = {
    localFolder: localFolderInput.value.trim(),
    remoteFolder: remoteFolderInput.value.trim(),
  };
  return report(call(Command.SaveSettings, { settings }));
}

async function pickFolder(): Promise<void> {
  const selected = await open({ directory: true, title: FOLDER_PICKER_TITLE });
  if (typeof selected === "string") localFolderInput.value = selected;
}

async function report(operation: Promise<unknown>): Promise<void> {
  try {
    await operation;
  } catch (error) {
    setStatus(String(error));
  }
}

function showSyncEvent(payload: string): void {
  const event = parseSyncEvent(payload);
  if (!event) {
    appendLog(payload);
    return;
  }
  const text = describeEvent(event);
  setStatus(text);
  appendLog(text);
}

function setStatus(text: string): void {
  statusText.textContent = text;
}

function appendLog(text: string): void {
  const item = document.createElement(LOG_ITEM_TAG);
  item.textContent = text;
  logList.prepend(item);
  while (logList.children.length > MAX_LOG_LINES) logList.lastElementChild?.remove();
}
