export {
  CLI_BINARY,
  ConfigEnv,
  NOT_LOGGED_IN_MESSAGE,
  RUNTIME_MODE_ENV,
  STOP_COMMAND,
  SYNC_NOW_COMMAND,
  SyncActionType,
  SyncEventType,
  UNSUPPORTED_COUNT_KEY,
} from "@proton-drive-unofficial/sync-protocol";

export const CREDENTIALS_STORE_ENV = "PROTON_DRIVE_CREDENTIALS_STORE";

export enum CliArgument {
  Json = "--json",
  FileConflictStrategy = "--file-conflict-strategy",
  FolderConflictStrategy = "--folder-conflict-strategy",
  SkipThumbnails = "--skip-thumbnails",
}

export enum CliCommand {
  List = "list",
  Upload = "upload",
  Download = "download",
  CreateFolder = "create-folder",
  Trash = "trash",
}

export const FILESYSTEM_GROUP = "filesystem";

export enum UploadFileConflictStrategy {
  NewRevision = "create-new-revision",
}

export enum DownloadFileConflictStrategy {
  Remove = "remove",
}

export enum FolderConflictStrategy {
  Merge = "merge",
}

export enum NodeType {
  File = "file",
  Folder = "folder",
}

export const PROTON_DOCUMENT_MEDIA_PREFIX = "application/vnd.proton.";

export const MASS_DELETION_MIN_COUNT = 10;
export const MASS_DELETION_MAX_RATIO = 0.5;

export const IGNORED_FILE_NAMES = [".DS_Store", ".directory", "Thumbs.db"];
export const IGNORED_FILE_SUFFIXES = [".part", ".crdownload", ".tmp", "~"];
export const IGNORED_FILE_PREFIXES = [".~lock.", ".#"];

export const HASH_ALGORITHM = "sha1";
export const HASH_ENCODING = "hex";
export const POSIX_SEPARATOR = "/";
export const CONFLICT_LABEL = "conflict";
export const TEXT_ENCODING = "utf8";
export const CURRENT_FOLDER = ".";
export const TIMESTAMP_UNSAFE_CHARACTERS = /[:.]/g;
export const TIMESTAMP_REPLACEMENT = "-";
export const SUCCESS_EXIT_CODE = 0;
export const LINE_EVENT = "line";

export const DEFAULT_POLL_INTERVAL_MS = 60_000;
export const DEFAULT_DEBOUNCE_MS = 2_000;
