# Third-party notices

Cairn is licensed under the GNU General Public License,
version 3 only. See `LICENSE`.

It is an unofficial, third-party application. It is not affiliated with,
endorsed by or supported by Proton AG.

## Bundled in the packages

### Proton Drive CLI

- Source: <https://github.com/ProtonDriveApps/sdk> (the `cli` folder)
- License: MIT, copyright (c) 2025-2026 Proton AG
- It is downloaded at build time from
  <https://proton.me/download/drive/cli/index.html> and installed next to the
  application. It is not stored in this repository.
- The MIT license covers the source code only. Use of Proton's services is
  governed by Proton's own terms.

### Bun runtime

The sync program and the Proton Drive CLI are single executables that embed the
Bun runtime. Bun is MIT licensed and includes third-party components under
their own licenses. See <https://bun.sh/docs/project/licensing>.

### Tauri and its plugins

Used under the MIT or Apache-2.0 licenses. The full list of Rust crates is in
`domains/desktop/frontend/src-tauri/Cargo.lock`.

### Application icon

The app and tray icon is an original drawing (`icons/source.svg`) of stacked
stones, made for this project and licensed under GPL-3.0-only like the rest of
the repository. It does not use any Proton logo.

## Trademarks

Proton, Proton Drive and the other Proton product names are trademarks of
Proton AG. They are used here only to say what the app works with.
