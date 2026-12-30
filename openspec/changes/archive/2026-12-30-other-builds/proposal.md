## Why

Several sessions build in one project at the same time, each in its own worktree, and none can see what the others build, wait for or test (issue #7). One evening with three builds, a session had to guess from session titles who was waiting for its merge, and full test runs side by side slowed each other down and failed by chance.

## What Changes

- `/kit:status` shows the other builds: the change, its worktree, its tasks done, what it waits for and who is testing.
- A proposal can hold a line `Waits for: <change>, <change>`. `/kit:next` and `/kit:status` say whether each one is merged yet.
- After a merge, `/kit:close` names the changes that waited for it.
- `/kit:verify` says when another verify run is going in this project, and offers to wait for it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `project-status`: other builds in status.
- `skill-routing`: what a change waits for.
- `change-close`: waiting changes named after the merge.
- `quality-gates`: another test run is named, with an offer to wait.

## Impact

A new `sessions.mjs`, used by `status.mjs`, `next.mjs`, `close.mjs` and `verify.mjs`, their skills, tests and evals.
