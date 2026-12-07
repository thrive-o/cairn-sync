# Sync engine

The sync engine is a headless Bun program in `domains/sync/server`. It keeps a
local folder and a Proton Drive folder identical in both directions. It drives
the official `proton-drive` command line tool, which has no background sync of
its own.

## How a cycle works

1. Load the saved state (what was identical after the previous cycle).
2. Scan the local folder and list the remote folder recursively.
3. Plan: compare local, remote and saved state for each path (`syncPlanner.ts`).
4. Guard: refuse the cycle when it would delete too many files.
5. Apply the actions one by one (`syncExecutor.ts`). A failed action does not
   stop the others.
6. Re-scan both sides and save the new state.

## Decision table

| Local | Remote | Saved | Action |
| ----- | ------ | ----- | ------ |
| yes | no | no | upload |
| no | yes | no | download |
| yes | yes | no | adopt when sizes match, else conflict |
| yes | yes | yes | upload, download, conflict or nothing, by what changed |
| yes | no | yes | delete local when unchanged, else upload |
| no | yes | yes | delete remote when unchanged, else download |
| no | no | yes | forget |

Local change is detected by content hash. Remote change is detected by size,
modification time and the claimed digest.

## Safety rules

- Remote deletions go to the Proton Drive trash, never a permanent delete.
- Uploads create a new revision, so remote history is kept.
- Concurrent edits keep both versions: the remote version takes the original
  name and the local version becomes a conflict copy.
- A cycle that would delete 10 or more files and more than half of the tracked
  files is refused.
- An unreadable or unrecognized remote listing fails the cycle. It is never read
  as an empty folder. This includes a name that could not be decrypted.

## Running it

The program is configured through environment variables:

| Variable | Meaning | Default |
| -------- | ------- | ------- |
| `PDS_LOCAL_FOLDER` | Local folder to sync | required |
| `PDS_REMOTE_FOLDER` | Existing remote folder (`/my-files/Sync`) | required |
| `PDS_STATE_FILE` | Saved state file, outside the synced folder | required |
| `PDS_POLL_INTERVAL_MS` | Interval between remote checks | 60000 |
| `PDS_DEBOUNCE_MS` | Quiet time after a local change before syncing | 2000 |

It prints one JSON event per line on standard output. It reads `sync-now` and
`stop` lines on standard input. Log in first with `proton-drive auth login`.

## Checked against the real CLI

Checked on 0.9.0 with a logged-in account, using a temporary folder that was
then moved to the trash:

- `filesystem create-folder`, `upload`, `list` and `trash` work with `--json`
  placed after the subcommand, as the adapter does.
- A listing is a JSON array. Each node has `type` (`file` or `folder`), a
  `name` object (`{"ok":true,"value":"..."}`), and `modificationTime` with
  second precision. A file also has `activeRevision` with `claimedSize` (the
  real size) and `claimedDigests.sha1`. `totalStorageSize` is the encrypted
  size and is not used.
- The parser reads these fields. The recorded output is in
  `src/testing/fixtures/` and is tested in `remoteListingParser.spec.ts`.
- The local hash is SHA-1, so it can be compared with Proton's claimed digest.
  Untracked files with the same size and digest are adopted without transfer.
- Uploading an identical file is skipped by the CLI.
- Remote paths start at `/my-files`. An empty folder lists as `[]`.

## Logged-out CLI

When a CLI call fails with "You need to login first", the engine emits an
`auth-required` event before `cycle-failed`. The desktop shell reacts by
starting the login.

## Shared protocol

Event types, action types, environment variable names, the stdin commands and
the CLI name live in `packages/sync-protocol` and are imported by the engine
and the desktop frontend. The Rust shell repeats them in `constants.rs` and
`sync_badge.rs`; `rustContract.spec.ts` fails when the two sides drift.

## Proton Docs and Sheets

Proton Docs and Sheets are not files: their nodes have a `mediaType` starting
with `application/vnd.proton.` and no `claimedSize`, and the CLI cannot
download them. The listing marks them as unsupported. They are skipped, never
deleted, counted in the cycle summary, and a local file with the same path is
not uploaded over them.

## Still unverified

- That `filesystem download` places the file inside the destination folder.
- The behavior of renamed or moved remote files. They look like a deletion and
  a new file.
- Large folders, many files and rate limits.
- `claimedDigests.sha1Verified` was `false` for uploaded files, so the digest
  is a claim by the uploader, not proof.

## Commands

```bash
bun run test
bun run lint
bun run typecheck
bun run --filter '*' --sequential build
```
