# Proposal

PRD: knowledge/prds/several-people-on-one-repo.md @ uncommitted
Milestone: M29

## Why

The kit assumes one person. When two to four people share a repo, each on their own branch, git and pull requests handle the code, but the kit's own files clash:
- `loose-ends.md` keeps every item in one data line with a shared counter, so two branches that each add a loose end always conflict on that line and both items get the same ID.
- New milestone IDs are the highest plus one (`roadmap.mjs` `nextId`), so two branches both take the same ID.
- `drift-log.md` relies on `merge=union`, which GitHub's merge button ignores (community report, unverified).
- Nobody hears when the roadmap changed on main while they worked on a branch.

## What Changes

- Loose ends are stored one file each under `<knowledge>/loose-ends/`. New ones are named by date and a short random part, never by ID. The first write after the update moves the old `loose-ends.md` into one file per item, the same on every machine.
- Adding a milestone no longer writes `roadmap.md`: the new milestone's file says where it goes (`after: M31`), and a reorder writes the full order. Two people reordering at once is a real disagreement, and git still asks a person.
- New drift entries are stored one file each under `<knowledge>/roadmaps/drift/`. Old rows stay in `drift-log.md`. The report and the check read both.
- IDs stay short (`L56`, `M32`). A duplicate ID after a merge is named by `/kit:loose-ends` and `roadmap.mjs check`. On a yes, the one added later on main gets the next free number and keeps a `was` note. This is the one exception to "IDs never change".
- `/kit:next` and `/kit:status` show at most 3 lines when the roadmap changed on main since the branch started (order, milestone files, new drift entries), the session's track first. They read git only and store nothing.
- When the docs page or the reports page has a merge conflict, `/kit:next` says to rebuild it, not merge it by hand.
- A solo project's output stays the same.
- Kit 2.7.0.

## Capabilities

### New Capabilities

### Modified Capabilities
- `loose-ends`: one file per item, the old file moved once, duplicate IDs found and renumbered on a yes.
- `roadmap`: one file per new drift entry, adding a milestone leaves `roadmap.md` alone, duplicate milestone IDs found and renumbered on a yes.
- `project-status`: the heads-up when the roadmap changed on main, and the rebuild advice for a generated page in conflict.

## Impact

- `plugins/kit/scripts/loose-ends.mjs`, `roadmap.mjs`, `status.mjs`, `next.mjs`, and the readers of loose ends (`design-system.mjs`, `lanes.mjs`).
- Skills: `loose-ends`, `roadmap`, `next`, `status`.
- Tests in `tests/kit/`, evals, CHANGELOG, plugin.json.
- No change to code conflicts, which stay with git and pull requests.
