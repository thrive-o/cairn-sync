import type { SyncActionType, SyncEventType } from "./constants";

export interface FileSignature {
  size: number;
  modifiedAtMs: number;
  digest?: string;
}

export interface LocalFile {
  path: string;
  hash: string;
  signature: FileSignature;
}

export interface RemoteFile {
  path: string;
  signature: FileSignature;
}

export interface RemoteTree {
  files: RemoteFile[];
  folders: string[];
  unsupported: string[];
}

export interface SyncedRecord {
  localHash: string;
  localSignature: FileSignature;
  remoteSignature: FileSignature;
}

export type SyncState = Record<string, SyncedRecord>;

export interface SyncAction {
  type: SyncActionType;
  path: string;
}

export interface SyncEvent {
  type: SyncEventType;
  action?: SyncAction;
  message?: string;
  counts?: Record<string, number>;
}

export type SyncEventListener = (event: SyncEvent) => void;
