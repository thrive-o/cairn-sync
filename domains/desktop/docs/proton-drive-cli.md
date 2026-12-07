# Proton Drive CLI download

The app uses the official `proton-drive` command line tool. It is not stored in
git and not built from source. A script downloads a pinned release at build
time and checks it against a SHA-512 checksum.

## Files

- `domains/desktop/frontend/protonDriveCli.manifest.json`: pinned version, one
  download URL and SHA-512 checksum per Linux build.
- `domains/desktop/frontend/scripts/fetchProtonDriveCli.ts`: downloads, verifies
  and installs the binary.
- `domains/desktop/frontend/src-tauri/binaries/`: install folder, ignored by
  git. The file is named `proton-drive-<target triple>`, which is the name
  Tauri expects for a sidecar.

## Use

```bash
bun run --cwd domains/desktop/frontend fetch:cli
bun run --cwd domains/desktop/frontend fetch:cli -- --target=aarch64-unknown-linux-gnu
```

Without `--target`, the script asks `rustc -vV` for the host target. It skips
the download when the installed file already matches the checksum. It refuses
to install anything whose checksum differs.

## Supported targets

| Target | Build |
| ------ | ----- |
| x86_64-unknown-linux-gnu | linux-x64 |
| aarch64-unknown-linux-gnu | linux-arm64 |
| x86_64-unknown-linux-musl | linux-x64-musl |
| aarch64-unknown-linux-musl | linux-arm64-musl |

## Updating the pinned version

1. Read the new version, URLs and checksums on
   `https://proton.me/download/drive/cli/index.html`.
2. Edit the manifest. The tests check that every URL contains the version and
   every checksum is 128 hex characters.
3. Run the fetch script and the sync engine tests.

## Notes

- The binary is about 96 MB because it embeds the Bun runtime.
- The checksum is published on the same site as the binary. It protects against
  corrupt or partial downloads, not against a compromised Proton download page.
- The CLI source is under the MIT license, but the compiled download has no
  license text of its own that was found. Check Proton's terms before
  publishing packages that contain the binary.
- The app must say it is a third-party application not supported by Proton.
