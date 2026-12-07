import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { TEXT_ENCODING } from "./constants";
import type { SyncState } from "./types";

const TEMP_SUFFIX = ".tmp";
const FILE_NOT_FOUND = "ENOENT";
const JSON_INDENT = 2;

export interface StateStore {
  load(): Promise<SyncState>;
  save(state: SyncState): Promise<void>;
}

export class FileStateStore implements StateStore {
  constructor(private readonly filePath: string) {}

  async load(): Promise<SyncState> {
    try {
      return JSON.parse(await readFile(this.filePath, TEXT_ENCODING)) as SyncState;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === FILE_NOT_FOUND) return {};
      throw error;
    }
  }

  async save(state: SyncState): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}${TEMP_SUFFIX}`;
    await writeFile(temporaryPath, JSON.stringify(state, null, JSON_INDENT));
    await rename(temporaryPath, this.filePath);
  }
}
