# Third-party notices

Proton Drive Bridge is licensed under the GNU General Public License,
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

### Proton Drive icon

The tray icon, also used as the app icon, is the Proton Drive logo. It is a
trademark of Proton AG and is not covered by the GPL-3.0-only license of this
project. Replace it if Proton does not allow this use.
