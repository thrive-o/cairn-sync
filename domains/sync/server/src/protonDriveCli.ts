import { posix } from "node:path";
import type { CommandResult, CommandRunner } from "./commandRunner";
import {
  CLI_BINARY,
  CliArgument,
  CliCommand,
  DownloadFileConflictStrategy,
  FILESYSTEM_GROUP,
  FolderConflictStrategy,
  SUCCESS_EXIT_CODE,
  UploadFileConflictStrategy,
} from "./constants";
import { parseRemoteListing, type RemoteListingItem } from "./remoteListingParser";
import type { RemoteFile, RemoteTree } from "./types";

export interface DriveCli {
  listRecursive(remoteRoot: string): Promise<RemoteTree>;
  ensureFolder(remotePath: string): Promise<void>;
  upload(localPath: string, remoteFolder: string): Promise<void>;
  download(remotePath: string, localFolder: string): Promise<void>;
  trash(remotePath: string): Promise<void>;
}

export class CliCommandError extends Error {
  constructor(
    readonly args: string[],
    readonly result: CommandResult,
  ) {
    super(`${CLI_BINARY} ${args.join(" ")} failed (${result.exitCode}): ${result.stderr.trim()}`);
  }
}

export class ProtonDriveCli implements DriveCli {
  constructor(private readonly run: CommandRunner) {}

  async listRecursive(remoteRoot: string): Promise<RemoteTree> {
    const tree: RemoteTree = { files: [], folders: [], unsupported: [] };
    await this.collect(remoteRoot, "", tree);
    return tree;
  }

  async ensureFolder(remotePath: string): Promise<void> {
    const parent = posix.dirname(remotePath);
    const name = posix.basename(remotePath);
    await this.execute([FILESYSTEM_GROUP, CliCommand.CreateFolder, CliArgument.Json, parent, name]);
  }

  async upload(localPath: string, remoteFolder: string): Promise<void> {
    await this.execute([
      FILESYSTEM_GROUP,
      CliCommand.Upload,
      CliArgument.Json,
      CliArgument.FileConflictStrategy,
      UploadFileConflictStrategy.NewRevision,
      CliArgument.FolderConflictStrategy,
      FolderConflictStrategy.Merge,
      CliArgument.SkipThumbnails,
      localPath,
      remoteFolder,
    ]);
  }

  async download(remotePath: string, localFolder: string): Promise<void> {
    await this.execute([
      FILESYSTEM_GROUP,
      CliCommand.Download,
      CliArgument.Json,
      CliArgument.FileConflictStrategy,
      DownloadFileConflictStrategy.Remove,
      CliArgument.FolderConflictStrategy,
      FolderConflictStrategy.Merge,
      remotePath,
      localFolder,
    ]);
  }

  async trash(remotePath: string): Promise<void> {
    await this.execute([FILESYSTEM_GROUP, CliCommand.Trash, CliArgument.Json, remotePath]);
  }

  private async collect(remoteRoot: string, relativeFolder: string, tree: RemoteTree) {
    const remoteFolder = posix.join(remoteRoot, relativeFolder);
    const result = await this.execute([
      FILESYSTEM_GROUP,
      CliCommand.List,
      CliArgument.Json,
      remoteFolder,
    ]);
    for (const item of parseRemoteListing(result.stdout)) {
      await this.collectItem(remoteRoot, relativeFolder, item, tree);
    }
  }

  private async collectItem(
    remoteRoot: string,
    relativeFolder: string,
    item: RemoteListingItem,
    tree: RemoteTree,
  ) {
    const relativePath = posix.join(relativeFolder, item.name);
    if (!item.isSyncable) {
      tree.unsupported.push(relativePath);
      return;
    }
    if (item.isFolder) {
      tree.folders.push(relativePath);
      await this.collect(remoteRoot, relativePath, tree);
      return;
    }
    tree.files.push(toRemoteFile(relativePath, item));
  }

  private async execute(args: string[]): Promise<CommandResult> {
    const result = await this.run(args);
    if (result.exitCode !== SUCCESS_EXIT_CODE) throw new CliCommandError(args, result);
    return result;
  }
}

function toRemoteFile(path: string, item: RemoteListingItem): RemoteFile {
  return {
    path,
    signature: { size: item.size, modifiedAtMs: item.modifiedAtMs, digest: item.digest },
  };
}
