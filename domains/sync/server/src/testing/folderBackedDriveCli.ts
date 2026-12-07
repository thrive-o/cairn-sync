import { cp, mkdir, readdir, rm, stat } from "node:fs/promises";
import { basename, join, posix } from "node:path";
import type { DriveCli } from "../protonDriveCli";
import type { RemoteTree } from "../types";

export class FolderBackedDriveCli implements DriveCli {
  failingUploads = new Set<string>();
  unsupportedPaths: string[] = [];
  listingError: Error | null = null;

  constructor(
    private readonly remoteRoot: string,
    readonly directory: string,
  ) {}

  async listRecursive(): Promise<RemoteTree> {
    if (this.listingError) throw this.listingError;
    const tree: RemoteTree = { files: [], folders: [], unsupported: [...this.unsupportedPaths] };
    await this.walk("", tree);
    return tree;
  }

  async ensureFolder(remotePath: string): Promise<void> {
    await mkdir(this.toDisk(remotePath), { recursive: true });
  }

  async upload(localPath: string, remoteFolder: string): Promise<void> {
    if (this.failingUploads.has(basename(localPath))) throw new Error("upload failed");
    await mkdir(this.toDisk(remoteFolder), { recursive: true });
    await cp(localPath, join(this.toDisk(remoteFolder), basename(localPath)));
  }

  async download(remotePath: string, localFolder: string): Promise<void> {
    await cp(this.toDisk(remotePath), join(localFolder, posix.basename(remotePath)));
  }

  async trash(remotePath: string): Promise<void> {
    await rm(this.toDisk(remotePath), { force: true });
  }

  private toDisk(remotePath: string): string {
    return join(this.directory, posix.relative(this.remoteRoot, remotePath));
  }

  private async walk(relativeFolder: string, tree: RemoteTree): Promise<void> {
    const entries = await readdir(join(this.directory, relativeFolder), { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = posix.join(relativeFolder, entry.name);
      if (entry.isDirectory()) {
        tree.folders.push(relativePath);
        await this.walk(relativePath, tree);
      } else {
        const stats = await stat(join(this.directory, relativePath));
        tree.files.push({
          path: relativePath,
          signature: { size: stats.size, modifiedAtMs: Math.trunc(stats.mtimeMs) },
        });
      }
    }
  }
}
