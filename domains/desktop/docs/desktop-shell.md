# Desktop shell

A Tauri 2 app for Linux. It shows the Proton Drive web app in its own window
and runs the sync engine as a background program.

The app is called Cairn and is licensed under GPL-3.0-only. Its identifier is
`eu.thriveo.cairn`. The icon is an original drawing, kept as `icons/source.svg`
with the PNG and ICO files rendered from it.

## What it does

- Opens `https://drive.proton.me` in a native window. Closing the window hides
  it to the tray.
- Sidebar with one icon per Proton app (Drive, Docs, Sheets, and so on). The
  icon of the open app is highlighted and carries a small sync badge.
- Header with back and forward buttons and the name of the open app. A button
  is enabled only when the history has an entry in that direction. A small
  arrow attached to the back button opens a native menu with the whole
  history, newest first, with the current entry checked.
- Dropping files on the window uploads them through the uploader of the open
  Proton page. They do not go to the synced folder. WebKitGTK only offers
  `text/uri-list` for files dragged from other apps, never `Files`, so Proton's
  own drop zone ignores them. The native drop events of the content view
  (paths and position) are therefore replayed into the page
  (`file_drop.rs`, `file_drop_bridge.js`): synthetic `dragenter`, `dragover` and
  `dragleave` events carry placeholder files so the "Drop to upload" overlay
  appears, and on drop the real files are streamed in 1 MiB base64 chunks and
  dispatched as a `drop` event with real `File` objects. Proton hides its
  overlay on any `dragleave` without a `relatedTarget` and after one second
  without `dragover`, so the bridge sets `relatedTarget`, repeats `dragover`
  every 300 ms while the drag is active and swallows the browser's own drag
  events during a bridged drag. Whole files are held in
  page memory, so very large files are heavy; folders are ignored. Navigation to
  `file://` URLs is refused (`drop_guard.rs`).
- Tray icon: the Cairn icon with a small badge for the sync state
  (syncing, synced, error). Menu: Open Proton Drive, Open synced folder (opens
  the local folder with `xdg-open`, or the settings window when none is set),
  Sync settings, Sync now, Quit.
- Settings window (local page, `src/`): the local folder, the Proton Drive
  folder, Save and start, Sync now, Stop, a status line and an event log.
- Starts the sync engine as a sidecar with the saved settings, forwards its
  JSON events to the settings window, and stops it on quit.
- Shows a notice that it is a third-party application not supported by Proton.

## Connecting the sync account

The sync engine uses the CLI, which has its own login, separate from the web
session in the app window. `auth.rs` runs it for the user:

1. After the first load of a Proton app page, the app runs one cheap CLI
   command. If the CLI answers "You need to login first", the login starts. The
   sync engine also asks for it with the `auth-required` event, and the
   "Connect account" button in the settings starts it on demand.
2. The app runs `proton-drive auth login --json`. The CLI prints the sign-in
   address (`signInUrl`) and waits.
3. The app opens that address in its own "Sign in to Proton Drive sync" window.
   The CLI also tries to open the system browser through `xdg-open`, so the
   login process runs with a no-op `xdg-open` first on its `PATH`.
4. When the user approves, the CLI exits with code 0, the window closes and
   the sync restarts. Closing the window cancels the login.

The settings window shows the progress through the `auth-state` event.

## Layout

| Path | Purpose |
| ---- | ------- |
| `src/<page>/` | Pages settings, sidebar, header: `.ts`, `.html`, `.css` |
| `src/shared/` | Shared backend bridge, icons, history rules, `theme.css` |
| `src-tauri/src/` | Rust: windows, tray, settings file, sync supervisor |
| `src-tauri/binaries/` | The CLI sidecar, ignored by git |
| `src-tauri/resources/` | The built `sync.js`, ignored by git |
| `scripts/` | CLI download, sync sidecar build, UI build into `dist/<page>/` |

The Rust modules are small: `windows.rs`, `tray.rs`, `local_folder.rs`, `settings.rs`,
`supervisor.rs` and `commands.rs`. Strings and numbers live in `constants.rs`.

The main window is a multiwebview window (Tauri `unstable` feature) with three
child webviews: `sidebar` and `header` (local pages) and `content` (the remote
Proton site, with no access to the app IPC). `windows.rs` computes the layout
from the size GTK allocates to the webview container (`window_room.rs`), not
from the window size: on Wayland the window size includes the client-side
decorations, which cut the right and bottom edges. The layout runs from an
idle callback, after the allocation: GTK drops a resize queued during the
allocation, which left every layout one resize late.

`shared/rustContract.spec.ts` checks that every command, event and badge name
used by the pages exists in the Rust code, and that every app id has an icon.

Other modules:

- `locking.rs`: a `locked()` helper that recovers a poisoned mutex.

- `apps.rs`, `navigation.rs`: the list of Proton apps and the app name for a URL.
- `sync_badge.rs`, `tray_badge.rs`: map sync events to a state and draw the badge.
- `history.rs`: pure history model (enabled buttons, menu entries).
- `history_webkit.rs`, `history_runtime.rs`: read the WebKitGTK back-forward
  list, which covers cross-origin entries, and show the native menu.

## Sidecars

One program ships next to the app executable: `proton-drive`, the official
CLI. See [the CLI download](proton-drive-cli.md).

The sync engine ships as a JavaScript bundle, `resources/sync.js`, built by
`bun run build:sync`. The CLI is a Bun executable, so the supervisor runs the
engine with it: `proton-drive run sync.js` with `BUN_BE_BUN=1`. This avoids a
second copy of the Bun runtime and halves the package size (about 97 MB to
47 MB for the deb). The engine removes `BUN_BE_BUN` from the environment of the
CLI processes it starts. The behavior is not documented by Proton, so re-test
it whenever the pinned CLI version changes. See
[the sync engine](../../sync/docs/sync-engine.md).

The supervisor passes the engine the CLI path in `PDS_CLI_PATH`. It falls
back to `proton-drive` on `PATH` when no bundled CLI sits beside the app.

## Settings and data

- Settings file `settings.json` in the app config folder.
- Sync state `sync-state.json` in the app data folder, outside the synced
  folder.
- The app never stores Proton credentials. Log in once with the bundled CLI:
  `proton-drive auth login`.

## Commands

```bash
bun run --cwd domains/desktop/frontend dev
bun run --cwd domains/desktop/frontend build
bun run --cwd domains/desktop/frontend prepare:sidecars
```

The `dev` and `build` scripts add `~/.cargo/bin` to `PATH` themselves, so Rust
installed with rustup works even in a terminal opened before the install.

System libraries needed on Debian and Ubuntu:

```bash
sudo apt install -y build-essential libwebkit2gtk-4.1-dev libsoup-3.0-dev \
  librsvg2-dev libayatana-appindicator3-dev libxdo-dev libssl-dev patchelf
```

## Not verified

- Logging in to Proton inside the web view.
- The tray icon, its badge and menu on a real desktop session.
- The native history menu on a real desktop session. Drag and drop was
  confirmed on the real Proton page. The JS bridge has no automated test: it
  needs a real WebKitGTK page and a pointer-driven drag. The sidebar and
  header layout was checked on a virtual X11 display.
- The approval step of the login, and the sync that restarts after it. The
  window opening on a logged-out CLI was checked on a virtual display.
- Starting the sync engine from the app with a logged-in account.
