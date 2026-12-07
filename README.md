# Proton Drive Bridge

An unofficial Linux desktop app for Proton Drive. It shows the Proton web apps
in a light native window and keeps a local folder in two-way sync with Proton
Drive through the official Proton Drive CLI.

This project is not affiliated with, endorsed by or supported by Proton AG.
Proton and Proton Drive are trademarks of Proton AG.

## Features

- Sidebar to switch between Proton apps (Drive, Docs, Sheets and more).
- Header with back and forward buttons, a history menu and the name of the open
  app.
- Two-way folder sync: new and changed files move in both directions,
  conflicts keep both versions, deletions go to the Proton trash, and a guard
  refuses suspicious mass deletions.
- Tray icon with a sync badge and a menu to open the app, sync now or quit.
- Drag and drop files on the window to upload them through the Proton page.
- Proton Docs and Sheets are not files and cannot be synced. They are skipped
  and never deleted.
- Your credentials are never stored by this app. The sync account is connected
  through a sign-in window inside the app, started automatically when needed.

## Install

Download the `.deb` or the `.AppImage` from the releases page, or build them
yourself as described below.

```bash
sudo apt install ./Proton\ Drive\ Bridge_0.1.0_amd64.deb
```

For the AppImage, make it executable and run it:

```bash
chmod +x Proton\ Drive\ Bridge_0.1.0_amd64.AppImage
./Proton\ Drive\ Bridge_0.1.0_amd64.AppImage
```

Open the app, sign in on the Proton page and approve the sync sign-in window
that opens. Then choose the local folder and an existing Proton Drive folder in
the sync settings.

## Build from source

Requirements: Linux, [Bun](https://bun.sh), [Rust](https://rustup.rs) and the
system libraries below.

```bash
sudo apt install -y build-essential libwebkit2gtk-4.1-dev libsoup-3.0-dev \
  librsvg2-dev libayatana-appindicator3-dev libxdo-dev libssl-dev patchelf
bun install
```

Run in development, or build the packages:

```bash
bun run --cwd domains/desktop/frontend dev
bun run --cwd domains/desktop/frontend build
```

The build downloads the official Proton Drive CLI at a pinned version and
verifies its SHA-512 checksum. The CLI is never committed to this repository.
Packages are written to
`domains/desktop/frontend/src-tauri/target/release/bundle/`.

## Check the code

```bash
bun run lint
bun run typecheck
bun run test
```

## Repository layout

| Path | Purpose |
| ---- | ------- |
| `domains/sync/server` | Sync engine, bundled as `sync.js` |
| `domains/desktop/frontend` | Tauri shell, UI pages and build scripts |
| `packages/sync-protocol` | Names shared by the sync engine and the shell |
| `packages/test-support` | Helpers shared by the test suites |
| `packages/issue-validation` | Title and layout check for GitHub issues |
| `docs/` | Project documentation and handoff notes |

More detail: [documentation index](docs/README.md),
[contributing](docs/contributing.md),
[sync engine](domains/sync/docs/sync-engine.md),
[desktop shell](domains/desktop/docs/desktop-shell.md).

## Versioning

The project follows [Semantic Versioning](https://semver.org) (`MAJOR.MINOR.PATCH`):

- `MAJOR` for incompatible changes, such as a new settings format that needs
  migration.
- `MINOR` for new features that keep existing behavior.
- `PATCH` for bug fixes only.

Versions below `1.0.0` may change between minor releases. Keep the version of
`package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml` equal;
a test checks this. Bump it in the commit that prepares a release.

## License

GPL-3.0-only. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
