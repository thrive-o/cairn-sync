import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export enum Command {
  GetSettings = "get_settings",
  SaveSettings = "save_settings",
  StopSync = "stop_sync",
  SyncNow = "sync_now",
  SyncBadge = "sync_badge",
  ListApps = "list_apps",
  CurrentNavigation = "current_navigation",
  NavigateToApp = "navigate_to_app",
  GoBack = "go_back",
  GoForward = "go_forward",
  CurrentHistory = "current_history",
  ShowHistoryMenu = "show_history_menu",
  OpenSettings = "open_settings",
  ConnectAccount = "connect_account",
}

export enum AppEvent {
  Sync = "sync-event",
  Log = "sync-log",
  Stopped = "sync-stopped",
  Navigated = "content-navigated",
  Badge = "sync-badge",
  History = "history-state",
  Auth = "auth-state",
}

export enum SyncBadge {
  Idle = "idle",
  Syncing = "syncing",
  Synced = "synced",
  Error = "error",
}

export enum AuthState {
  Waiting = "waiting",
  Connected = "connected",
  Failed = "failed",
}

export interface Settings {
  localFolder: string;
  remoteFolder: string;
}

export interface ProtonApp {
  id: string;
  name: string;
  url: string;
  host: string;
}

export interface HistoryState {
  canGoBack: boolean;
  canGoForward: boolean;
  hasHistory: boolean;
}

export interface NavigationState {
  url: string;
  appId: string | null;
  title: string;
}

export function call<T = void>(command: Command, args?: Record<string, unknown>): Promise<T> {
  return invoke<T>(command, args);
}

export function subscribe<T>(event: AppEvent, handler: (payload: T) => void): Promise<void> {
  return listen<T>(event, ({ payload }) => handler(payload)).then(() => undefined);
}

export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}
