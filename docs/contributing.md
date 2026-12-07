# Contributing

## Issues

Every issue must use one of the forms in `.github/ISSUE_TEMPLATE/`. Blank
issues are disabled in `config.yml`, so GitHub only offers the forms.

| Form | Use for | Title prefix |
| ---- | ------- | ------------ |
| `bug_report.yml` | Something does not work as documented | `fix(scope): ...` |
| `feature_request.yml` | A change or a new capability | `feat(scope): ...` |

Titles follow Conventional Commits. Do not paste credentials, tokens or private
file names. Problems with Proton services themselves belong to Proton support;
the config links there.

## Automatic check

The forms cannot enforce a title or stop someone from creating an issue through
the API, so the workflow `.github/workflows/validate-issue.yml` checks every
opened, edited or reopened issue with `packages/issue-validation`:

- The title matches Conventional Commits and is not the untouched placeholder
  (`fix(scope): short description`).
- The body contains every required heading of at least one form. The headings
  are read from the form files, so editing a form needs no code change.

A failing issue gets the `invalid` label and one comment listing the problems.
The comment is edited, not repeated, on later edits. Fixing the issue removes
the label. Nothing is closed automatically.

Run the rules locally with `bun test` in `packages/issue-validation`. Behavior:
`packages/issue-validation/behaviors/V01_Issue-validation.feature`.

The labels `bug`, `enhancement` and `invalid` are GitHub's defaults and must
exist in the repository.

## Releases

Pushing a tag `vMAJOR.MINOR.PATCH` runs `.github/workflows/release.yml` on
`ubuntu-22.04`:

1. The tag must equal the `version` in `package.json`, otherwise the run fails.
2. `bun run build` produces the deb and the AppImage (targets in
   `tauri.conf.json`). The AppImage step runs with
   `APPIMAGE_EXTRACT_AND_RUN=1` and `NO_STRIP=true`, because runners have no
   FUSE.
3. A draft GitHub release is created with both files and generated notes. Review
   the draft and publish it by hand.

The workflow does not run lint or tests: run them before tagging. Flatpak is not
part of the release yet, and neither deb nor AppImage has an official store.
