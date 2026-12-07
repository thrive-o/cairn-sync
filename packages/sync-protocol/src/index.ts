export const CLI_BINARY = "proton-drive";
export const RUNTIME_MODE_ENV = "BUN_BE_BUN";
export const UNSUPPORTED_COUNT_KEY = "unsupported";
export const NOT_LOGGED_IN_MESSAGE = "You need to login first";

export const SYNC_NOW_COMMAND = "sync-now";
export const STOP_COMMAND = "stop";

export enum ConfigEnv {
  LocalFolder = "PDS_LOCAL_FOLDER",
  RemoteFolder = "PDS_REMOTE_FOLDER",
  StateFile = "PDS_STATE_FILE",
  PollIntervalMs = "PDS_POLL_INTERVAL_MS",
  DebounceMs = "PDS_DEBOUNCE_MS",
  CliPath = "PDS_CLI_PATH",
}

export enum SyncEventType {
  CycleStarted = "cycle-started",
  ActionApplied = "action-applied",
  ActionFailed = "action-failed",
  CycleCompleted = "cycle-completed",
  CycleFailed = "cycle-failed",
  AuthRequired = "auth-required",
}

export enum SyncActionType {
  Upload = "upload",
  Download = "download",
  DeleteLocal = "deleteLocal",
  DeleteRemote = "deleteRemote",
  Conflict = "conflict",
  Adopt = "adopt",
  Forget = "forget",
}
