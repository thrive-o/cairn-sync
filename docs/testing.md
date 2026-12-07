# Testing

Run everything with `bun run test` (sync, protocol, frontend, issue
validation, Rust). Every
JavaScript and TypeScript file with behavior has a `.spec.ts` next to it, using
`bun:test`.

## Layers

- Pure logic (`domains/sync/server/src`, `src/shared`, `syncEvents`): direct
  unit specs.
- Page modules (`src/{header,sidebar,settings}`): real page HTML in happy-dom
  with a fake Tauri bridge.
- Drag and drop bridge (`src-tauri/src/file_drop_bridge.spec.ts`): the script
  runs in happy-dom.
- Build scripts (`scripts/*.spec.ts`): run as a child process in a temporary
  directory.
- Sync engine process (`domains/sync/server/src/main.spec.ts`): child process
  with a fake CLI and stdin commands.
- Issue validation (`packages/issue-validation/src`): pure rules, the real form
  files, and the check script as a child process.

## Helpers

Shared by both domains, in `packages/test-support`:

- `runBunScript` and `spawnBunScript`: run a Bun script in a child process with
  a minimal environment.
- `useTempDirectory(prefix)`: a temporary directory created and removed around
  each test.
- `waitUntil` and `sleep`: wait for a condition instead of a fixed delay where
  possible. Fixed sleeps remain only to prove that something does not happen.

Desktop frontend only, in `domains/desktop/frontend/src/testing`:

- `dom.ts`: `useDom()` registers happy-dom for one spec file and removes it
  afterwards; `showPage(url)` loads a page's real HTML without its scripts;
  `freshImport(url)` evaluates a page module again, because pages run on import.
- `fakeTauri.ts`: replaces the Tauri `invoke`, `listen` and dialog modules.
  Every spec that touches the bridge must use it (`backend.spec.ts` does, and
  resets it in `beforeEach`), since `mock.module` is
  process-wide. `respondTo` answers a command with a value, `respondWith` with
  a function (for failures). `settle()` waits one task for the async page code
  to finish.
- `openPage.ts`: `openPage(page, responses, prepare?)` resets the fake bridge,
  loads the page HTML, answers the startup commands and runs the page module.

Page ids live in `elementIds.ts` next to each page so specs and pages share
them.

## Conventions

- Tests come first in a spec file and their helpers after them.
- Names that cross the Rust boundary come from the `Command`, `AppEvent`,
  `SyncBadge` and `AuthState` enums, not from string literals.
- A spec that replaces a global restores it in `afterEach`; a spec that starts
  a process stops it in `afterEach`, so a failed assertion leaks nothing.

## Known limits

- happy-dom ignores `dataTransfer` in the `DragEvent` constructor; the bridge
  spec swaps in a minimal `DragEvent` that keeps it. happy-dom also reports
  empty layout rectangles, so specs that need one stub it.
- `src/shared/rustContract.spec.ts` and the one in `packages/sync-protocol`
  read the Rust sources, so they depend on the file layout of `src-tauri/src`.
- `settle()` and the keep-alive checks of the bridge rely on timers.
- `fetchProtonDriveCli` is tested only for an unsupported target; the download,
  checksum and install steps need the network and are covered by
  `cliDownload.spec.ts` for their pure parts.
- `main.spec.ts` uses a shell script as fake CLI because it runs the engine as a
  real process; the in-process `folderBackedDriveCli` cannot be used there.
- `constants.ts` and `types.ts` hold only declarations and have no spec.
- `versionConsistency.spec.ts` keeps `package.json`, `tauri.conf.json` and
  `Cargo.toml` on the same semantic version.
- The Rust backend has its own tests (`cargo test`).
