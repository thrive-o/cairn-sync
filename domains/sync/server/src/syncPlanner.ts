import { SyncActionType } from "./constants";
import { sameSignature } from "./signature";
import type { LocalFile, RemoteFile, SyncAction, SyncedRecord, SyncState } from "./types";

export interface PlanInput {
  local: LocalFile[];
  remote: RemoteFile[];
  state: SyncState;
}

export function planSync({ local, remote, state }: PlanInput): SyncAction[] {
  const localByPath = indexByPath(local);
  const remoteByPath = indexByPath(remote);
  const paths = new Set([...localByPath.keys(), ...remoteByPath.keys(), ...Object.keys(state)]);
  return [...paths]
    .sort()
    .map((path) => decide(path, localByPath.get(path), remoteByPath.get(path), state[path]))
    .filter((action): action is SyncAction => action !== null);
}

function indexByPath<T extends { path: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.path, item]));
}

function decide(
  path: string,
  local: LocalFile | undefined,
  remote: RemoteFile | undefined,
  record: SyncedRecord | undefined,
): SyncAction | null {
  const type = decideType(local, remote, record);
  return type === null ? null : { type, path };
}

function decideType(
  local: LocalFile | undefined,
  remote: RemoteFile | undefined,
  record: SyncedRecord | undefined,
): SyncActionType | null {
  if (!record) return decideUntracked(local, remote);
  if (local && remote) return decideBothPresent(local, remote, record);
  if (local)
    return local.hash === record.localHash ? SyncActionType.DeleteLocal : SyncActionType.Upload;
  if (remote)
    return isRemoteChanged(remote, record) ? SyncActionType.Download : SyncActionType.DeleteRemote;
  return SyncActionType.Forget;
}

function decideUntracked(
  local: LocalFile | undefined,
  remote: RemoteFile | undefined,
): SyncActionType | null {
  if (local && remote)
    return isSameContent(local, remote) ? SyncActionType.Adopt : SyncActionType.Conflict;
  if (local) return SyncActionType.Upload;
  if (remote) return SyncActionType.Download;
  return null;
}

function decideBothPresent(
  local: LocalFile,
  remote: RemoteFile,
  record: SyncedRecord,
): SyncActionType | null {
  const localChanged = local.hash !== record.localHash;
  const remoteChanged = isRemoteChanged(remote, record);
  if (localChanged && remoteChanged) return SyncActionType.Conflict;
  if (localChanged) return SyncActionType.Upload;
  if (remoteChanged) return SyncActionType.Download;
  return null;
}

function isRemoteChanged(remote: RemoteFile, record: SyncedRecord): boolean {
  return !sameSignature(remote.signature, record.remoteSignature);
}

function isSameContent(local: LocalFile, remote: RemoteFile): boolean {
  const sameSize = local.signature.size === remote.signature.size;
  const digest = remote.signature.digest;
  return sameSize && (digest === undefined || digest === local.hash);
}
