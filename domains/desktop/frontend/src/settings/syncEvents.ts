import { SyncEventType, UNSUPPORTED_COUNT_KEY } from "@proton-drive-unofficial/sync-protocol";

export interface SyncEventPayload {
  type: string;
  message?: string;
  action?: { type: string; path: string };
  counts?: Record<string, number>;
}

const SYNCING_TEXT = "Syncing...";
const UP_TO_DATE_TEXT = "Up to date";
const FAILED_ACTION_PREFIX = "Failed";
const FAILED_CYCLE_PREFIX = "Sync failed:";
const UNSUPPORTED_LABEL = "skipped (Proton Docs and Sheets cannot be synced)";

export function parseSyncEvent(line: string): SyncEventPayload | null {
  try {
    const parsed = JSON.parse(line);
    return typeof parsed?.type === "string" ? (parsed as SyncEventPayload) : null;
  } catch {
    return null;
  }
}

export function describeEvent(event: SyncEventPayload): string {
  switch (event.type) {
    case SyncEventType.CycleStarted:
      return SYNCING_TEXT;
    case SyncEventType.ActionApplied:
      return `${event.action?.type}: ${event.action?.path}`;
    case SyncEventType.ActionFailed:
      return `${FAILED_ACTION_PREFIX} ${event.action?.type} ${event.action?.path}: ${event.message}`;
    case SyncEventType.CycleCompleted:
      return describeCounts(event.counts);
    case SyncEventType.CycleFailed:
      return `${FAILED_CYCLE_PREFIX} ${event.message}`;
    default:
      return event.type;
  }
}

function describeCounts(counts: Record<string, number> | undefined): string {
  const entries = Object.entries(counts ?? {});
  if (entries.length === 0) return UP_TO_DATE_TEXT;
  return entries.map(([type, count]) => `${count} ${labelOf(type)}`).join(", ");
}

function labelOf(countKey: string): string {
  return countKey === UNSUPPORTED_COUNT_KEY ? UNSUPPORTED_LABEL : countKey;
}
