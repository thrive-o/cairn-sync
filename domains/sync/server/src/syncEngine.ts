import {
  MASS_DELETION_MAX_RATIO,
  MASS_DELETION_MIN_COUNT,
  NOT_LOGGED_IN_MESSAGE,
  SyncActionType,
  SyncEventType,
  UNSUPPORTED_COUNT_KEY,
} from "./constants";
import { scanLocal } from "./localScanner";
import { CliCommandError, type DriveCli } from "./protonDriveCli";
import type { StateStore } from "./stateStore";
import { SyncExecutor } from "./syncExecutor";
import { planSync } from "./syncPlanner";
import type {
  LocalFile,
  RemoteFile,
  RemoteTree,
  SyncAction,
  SyncEventListener,
  SyncState,
} from "./types";

export interface SyncEngineOptions {
  localRoot: string;
  remoteRoot: string;
  cli: DriveCli;
  stateStore: StateStore;
  onEvent?: SyncEventListener;
  clock?: () => Date;
}

export class MassDeletionError extends Error {}

export class SyncEngine {
  private readonly emit: SyncEventListener;
  private readonly clock: () => Date;

  constructor(private readonly options: SyncEngineOptions) {
    this.emit = options.onEvent ?? (() => undefined);
    this.clock = options.clock ?? (() => new Date());
  }

  async runCycle(): Promise<void> {
    this.emit({ type: SyncEventType.CycleStarted });
    try {
      const counts = await this.syncOnce();
      this.emit({ type: SyncEventType.CycleCompleted, counts });
    } catch (error) {
      if (isLoggedOut(error)) this.emit({ type: SyncEventType.AuthRequired });
      this.emit({ type: SyncEventType.CycleFailed, message: errorMessage(error) });
      throw error;
    }
  }

  private async syncOnce(): Promise<Record<string, number>> {
    const previous = await this.options.stateStore.load();
    const { local, remote } = await this.snapshot(previous);
    const unsupported = new Set(remote.unsupported);
    const syncableLocal = local.filter((file) => !unsupported.has(file.path));
    const actions = planSync({ local: syncableLocal, remote: remote.files, state: previous });
    guardMassDeletion(actions, Object.keys(previous).length);

    const executor = new SyncExecutor({
      localRoot: this.options.localRoot,
      remoteRoot: this.options.remoteRoot,
      cli: this.options.cli,
      knownRemoteFolders: remote.folders,
      clock: this.clock,
    });
    const failedPaths = await this.applyAll(executor, actions);
    await this.persist(previous, failedPaths);
    return withUnsupported(countByType(actions, failedPaths), unsupported.size);
  }

  private async applyAll(executor: SyncExecutor, actions: SyncAction[]): Promise<Set<string>> {
    const failedPaths = new Set<string>();
    for (const action of actions) {
      try {
        await executor.apply(action);
        this.emit({ type: SyncEventType.ActionApplied, action });
      } catch (error) {
        failedPaths.add(action.path);
        this.emit({ type: SyncEventType.ActionFailed, action, message: errorMessage(error) });
      }
    }
    return failedPaths;
  }

  private async snapshot(previous: SyncState): Promise<{ local: LocalFile[]; remote: RemoteTree }> {
    const local = await scanLocal(this.options.localRoot, previous);
    const remote = await this.options.cli.listRecursive(this.options.remoteRoot);
    return { local, remote };
  }

  private async persist(previous: SyncState, failedPaths: Set<string>): Promise<void> {
    const { local, remote } = await this.snapshot(previous);
    const next = buildState(local, remote.files, previous, failedPaths);
    await this.options.stateStore.save(next);
  }
}

function buildState(
  local: LocalFile[],
  remote: RemoteFile[],
  previous: SyncState,
  failedPaths: Set<string>,
): SyncState {
  const remoteByPath = new Map(remote.map((file) => [file.path, file]));
  const next: SyncState = {};
  for (const file of local) {
    const counterpart = remoteByPath.get(file.path);
    if (!counterpart || failedPaths.has(file.path)) continue;
    next[file.path] = {
      localHash: file.hash,
      localSignature: file.signature,
      remoteSignature: counterpart.signature,
    };
  }
  for (const path of failedPaths) {
    const record = previous[path];
    if (record) next[path] = record;
  }
  return next;
}

function withUnsupported(
  counts: Record<string, number>,
  unsupportedCount: number,
): Record<string, number> {
  return unsupportedCount > 0 ? { ...counts, [UNSUPPORTED_COUNT_KEY]: unsupportedCount } : counts;
}

function guardMassDeletion(actions: SyncAction[], trackedCount: number): void {
  const deletions = actions.filter(
    (action) =>
      action.type === SyncActionType.DeleteLocal || action.type === SyncActionType.DeleteRemote,
  ).length;
  const isMassDeletion =
    deletions >= MASS_DELETION_MIN_COUNT && deletions > trackedCount * MASS_DELETION_MAX_RATIO;
  if (isMassDeletion) {
    throw new MassDeletionError(
      `Refusing to apply ${deletions} deletions out of ${trackedCount} tracked files`,
    );
  }
}

function countByType(actions: SyncAction[], failedPaths: Set<string>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const action of actions) {
    if (failedPaths.has(action.path)) continue;
    counts[action.type] = (counts[action.type] ?? 0) + 1;
  }
  return counts;
}

function isLoggedOut(error: unknown): boolean {
  return error instanceof CliCommandError && error.result.stderr.includes(NOT_LOGGED_IN_MESSAGE);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
