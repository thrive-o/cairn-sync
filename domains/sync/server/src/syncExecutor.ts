import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { SyncActionType } from "./constants";
import { ancestorsOf, conflictCopyPath, parentOf, toRemotePath } from "./pathUtils";
import type { DriveCli } from "./protonDriveCli";
import type { SyncAction } from "./types";

export interface ExecutorOptions {
  localRoot: string;
  remoteRoot: string;
  cli: DriveCli;
  knownRemoteFolders: Iterable<string>;
  clock: () => Date;
}

export class SyncExecutor {
  private readonly remoteFolders: Set<string>;

  constructor(private readonly options: ExecutorOptions) {
    this.remoteFolders = new Set(options.knownRemoteFolders);
  }

  async apply(action: SyncAction): Promise<void> {
    switch (action.type) {
      case SyncActionType.Upload:
        return this.upload(action.path);
      case SyncActionType.Download:
        return this.download(action.path);
      case SyncActionType.DeleteLocal:
        return rm(this.localPath(action.path), { force: true });
      case SyncActionType.DeleteRemote:
        return this.options.cli.trash(toRemotePath(this.options.remoteRoot, action.path));
      case SyncActionType.Conflict:
        return this.resolveConflict(action.path);
      case SyncActionType.Adopt:
      case SyncActionType.Forget:
        return;
    }
  }

  private async upload(relativePath: string): Promise<void> {
    await this.ensureRemoteAncestors(relativePath);
    const remoteFolder = toRemotePath(this.options.remoteRoot, parentOf(relativePath));
    await this.options.cli.upload(this.localPath(relativePath), remoteFolder);
  }

  private async download(relativePath: string): Promise<void> {
    const localFolder = dirname(this.localPath(relativePath));
    await mkdir(localFolder, { recursive: true });
    await this.options.cli.download(
      toRemotePath(this.options.remoteRoot, relativePath),
      localFolder,
    );
  }

  private async resolveConflict(relativePath: string): Promise<void> {
    const copyPath = conflictCopyPath(relativePath, this.options.clock());
    await rename(this.localPath(relativePath), this.localPath(copyPath));
    await this.download(relativePath);
    await this.upload(copyPath);
  }

  private async ensureRemoteAncestors(relativePath: string): Promise<void> {
    for (const ancestor of ancestorsOf(relativePath)) {
      if (this.remoteFolders.has(ancestor)) continue;
      await this.options.cli.ensureFolder(toRemotePath(this.options.remoteRoot, ancestor));
      this.remoteFolders.add(ancestor);
    }
  }

  private localPath(relativePath: string): string {
    return join(this.options.localRoot, relativePath);
  }
}
