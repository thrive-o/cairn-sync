# Proton Drive Bridge

A Linux desktop app that wraps the Proton Drive web app in a lightweight
Tauri window and keeps a local folder in two-way sync with Proton Drive through
the official Proton Drive CLI.

## Layout

| Path | Purpose | Status |
| ---- | ------- | ------ |
| `domains/sync/server` | Sync engine, a Bun sidecar | Built and tested |
| `domains/desktop/frontend` | Tauri shell, CLI download | deb, AppImage |
| `packages/sync-protocol` | Event, action and env names shared | Tested |
| `packages/test-support` | Test helpers shared by the domains | Tested |
| `packages/issue-validation` | GitHub issue title and layout check | Tested |

See [testing](testing.md), [contributing](contributing.md),
[the sync engine](../domains/sync/docs/sync-engine.md),
[the CLI download](../domains/desktop/docs/proton-drive-cli.md) and
[the desktop shell](../domains/desktop/docs/desktop-shell.md).

## License

GPL-3.0-only. See `LICENSE` and `THIRD_PARTY_NOTICES.md`. This is an unofficial
application, not affiliated with or supported by Proton AG.

## Targets

Linux only. The deb and the AppImage are built by `bun run build` and by the
release workflow (see [contributing](contributing.md)). Flatpak is planned and
not built.
