PRD: knowledge/prds/agent-tracks.md @ uncommitted
Milestone: M28

## Why

Several agents on one project all drift back to the roadmap's single current milestone. On Acme after kit 2.2, three agents given three jobs kept proposing the same task, even when told "do the other thing". A session has no idea which track it is on, so `/kit:next` and `/kit:status` give every agent the same answer.

## What Changes

- A session has a **track**: a milestone (or an open explore). It is remembered per worktree in the worktree's own git folder (`<git-dir>/kit-track`), read from the branch (a milestone's `branches` or `changes` link), or asked once when two or more milestones are active.
- `roadmap.mjs track` shows, sets or clears it. `/kit:next` answers for the track ("For M28: ..."), says when the last task is left, and asks what to pick when the track is out of tasks.
- `/kit:status` marks the session's track and lists it first.
- Off-track work never stops for a drift entry: one dated line goes in the track's milestone file (`roadmap.mjs note`).
- Each milestone can hold its own `Now:` line (`roadmap.mjs now --id`); the report shows them under Now.
- `drift-log.md` merges with `merge=union` (a `.gitattributes` next to it), so two branches that each add a row keep both.
- The routing block and this repo's `CLAUDE.md` and drift rules say: the user's word wins; stay on your track; note off-track work.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `roadmap`: session track, a Now line per milestone, off-track notes, drift log that merges.
- `skill-routing`: next answers for the session's track.
- `project-status`: status marks the session's track.

## Impact

`plugins/kit/scripts/roadmap.mjs`, `next.mjs`, `status.mjs`, `lanes.mjs`; skills `next`, `status`, `roadmap`; tests; this repo's `CLAUDE.md` and `knowledge/roadmaps/drift-log.md`. Kit 2.3.0. Projects with one active milestone see no change.
