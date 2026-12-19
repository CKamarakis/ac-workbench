# Proposal

## Why

A milestone's `Resume:` note says where it stopped when it was paused. When the milestone becomes active again, the old note stays, so the report and `/kit:status` keep showing a stale "stopped after T3" for a track that is being worked on. The user asked for it to be cleared (decision D7 in `roadmap-tracks-checkpoint`, left as "later"). Loose end L37.

## What Changes

- Setting a paused or planned milestone to `active` (`roadmap.mjs status --to active`) removes its `Resume:` line under Notes.
- Switching to a milestone at a checkpoint (`decide --switch-to`) removes the `Resume:` line of the milestone switched to.
- The removed note is printed once ("where it stopped"), so it's seen at the moment work starts again, and `/kit:roadmap` shows it.
- Only `Resume:` lines under `## Notes` go, never one inside a comment. A `Resume:` line in another section, the user's other notes and spacing elsewhere stay. Pausing keeps the note.

```
paused M4 (Resume: stopped after T3 ...)  --status --to active / decide --switch-to M4-->  active M4 (no Resume line)
```

## Capabilities

### New Capabilities

### Modified Capabilities
- `roadmap`: one added requirement, "Resume note cleared when active again".

## Impact

`plugins/kit/scripts/roadmap.mjs` (`setStatus`, `decide`, a shared helper that removes the note), the roadmap skill's moments, tests in `tests/kit/roadmap-tracks.test.mjs`. No migration: a milestone that is already active with an old note keeps it until its status is set again. Kit 2.3.2.
