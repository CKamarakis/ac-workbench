# Proposal

## Why

The archive gate compares a fingerprint of the project's code with the one verify saved, and blocks when they differ. Some projects write records that aren't code, such as eval results. In the kit repo, running `npm run evals` after verify writes 22 result files under `evals/*/runs/`, and the archive is then blocked until verify runs again, a full test run of about 12 minutes (release of kit 2.6.2, 2026-12-23). The kit has a fixed list of what isn't code, and no way for a project to add to it.

## What Changes

- A project setting in `.claude/kit.json`: `"verify": { "not_code": ["evals/*/runs"] }`. Each entry is a folder, a file or a pattern (`*` within one folder level, `**` across levels) that the fingerprint leaves out, next to the kit's own list.
- Entries are checked: a string, relative, with no `..` and not starting with `-` or `:`. An entry that fails is ignored and the run says so, so a typo never turns the gate off for the whole project.
- The kit repo sets `evals/*/runs`.
- Kit 2.6.3.

```
verify run --> fingerprint = project files - (kit's list + verify.not_code) --> saved in verify.md
archive    --> same fingerprint now == saved? --> allowed : blocked, names the changed files
```

## Capabilities

### New Capabilities

### Modified Capabilities
- `quality-gates`: a new requirement, the archive gate's code fingerprint also leaves out the paths a project lists in `verify.not_code`.

## Impact

- `plugins/kit/scripts/verify.mjs` (`codeTree`), `tests/kit/hooks.test.mjs`, `.claude/kit.json` here, the verify skill's note on the gate, CHANGELOG.
