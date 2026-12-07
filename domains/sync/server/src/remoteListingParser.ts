import { NodeType, PROTON_DOCUMENT_MEDIA_PREFIX } from "./constants";

export interface RemoteListingItem {
  name: string;
  isFolder: boolean;
  size: number;
  modifiedAtMs: number;
  isSyncable: boolean;
  digest?: string;
}

export class RemoteListingFormatError extends Error {}

interface RawName {
  ok?: boolean;
  value?: string;
}

interface RawRevision {
  claimedSize?: number;
  claimedDigests?: { sha1?: string };
}

interface RawNode {
  name?: RawName | string;
  type?: string;
  mediaType?: string;
  modificationTime?: string;
  activeRevision?: RawRevision;
}

export function parseRemoteListing(stdout: string): RemoteListingItem[] {
  const parsed = parseJson(stdout);
  if (!Array.isArray(parsed)) {
    throw new RemoteListingFormatError("Listing output is not a list");
  }
  return parsed.map((node) => toListingItem(node as RawNode));
}

function parseJson(stdout: string): unknown {
  try {
    return JSON.parse(stdout);
  } catch {
    throw new RemoteListingFormatError("Listing output is not valid JSON");
  }
}

function toListingItem(node: RawNode): RemoteListingItem {
  const name = resolveName(node.name);
  const modifiedAtMs = Date.parse(node.modificationTime ?? "");
  if (Number.isNaN(modifiedAtMs)) {
    throw new RemoteListingFormatError(`Listing item "${name}" has no modification time`);
  }
  if (node.type === NodeType.Folder) {
    return { name, isFolder: true, size: 0, modifiedAtMs, isSyncable: true };
  }
  if (node.type === NodeType.File) return toFileItem(name, modifiedAtMs, node);
  throw new RemoteListingFormatError(`Listing item "${name}" has unsupported type ${node.type}`);
}

function toFileItem(name: string, modifiedAtMs: number, node: RawNode): RemoteListingItem {
  if (node.mediaType?.startsWith(PROTON_DOCUMENT_MEDIA_PREFIX)) {
    return { name, isFolder: false, size: 0, modifiedAtMs, isSyncable: false };
  }
  const revision = node.activeRevision;
  if (typeof revision?.claimedSize !== "number") {
    throw new RemoteListingFormatError(`Listing item "${name}" has no revision size`);
  }
  return {
    name,
    isFolder: false,
    size: revision.claimedSize,
    modifiedAtMs,
    isSyncable: true,
    digest: revision.claimedDigests?.sha1,
  };
}

function resolveName(name: RawName | string | undefined): string {
  const value = typeof name === "string" ? name : name?.ok ? name.value : undefined;
  if (!value) throw new RemoteListingFormatError("Listing item has no readable name");
  return value;
}
