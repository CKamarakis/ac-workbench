# Design

## Context

Kit 2.6.4 assumes one person. M28 made each track's Now line and off-track notes merge cleanly between worktrees. This change covers the kit's own files when two to four people each work on their own branch (PRD `knowledge/prds/several-people-on-one-repo.md`, explore record `knowledge/explore/several-people.md`). Code conflicts stay with git and pull requests.

What clashes today, found in the code on 2026-12-23:
- `loose-ends.mjs` renders the whole of `loose-ends.md` from one state object, with a `next` counter, and keeps it in one data comment line. Any two adds on different branches conflict on that line.
- `roadmap.mjs` `nextId` is the highest milestone ID plus one.
- `roadmap.mjs` `addDrift` appends a row to `drift-log.md`, which relies on `merge=union`.

## Goals / Non-Goals

**Goals:**
- Parallel adds of loose ends, drift entries and milestones never conflict in the kit's files, and a duplicate ID is fixed after a merge on a yes.
- A one-to-three-line heads-up when main changed the roadmap since the branch started.
- No change in a solo project's output.

**Non-Goals:**
- Owners, a list of people, "who's on it", locks, permissions.
- Moving old loose ends or old drift rows.
- Code conflicts.

## Decisions

### D1 One file per loose end
New items go to `<knowledge>/loose-ends/<added>-<6 hex>.md`: a heading with the ID and text, then the item as JSON in the same data comment shape as today (`<!-- kit-loose-end {...} -->`). `readLooseEnds` returns the old file's items plus every folder item. The next ID is the highest ID across both, plus one, so `state.next` is no longer the source of the next ID. An update writes only that item's file. The old `loose-ends.md` is never written again: a change to one of its items goes to `<knowledge>/loose-ends/<ID>.md`, and readers use that file in place of the old row. Alice closing `L12` and Bob closing `L30` write two different files, so git merges them without a conflict. Two people changing the same item still conflict, as for any file.
- Why a random part and not the ID in the file name: two branches that both take `L56` then create two different files, so git never sees a clash.
- The human-readable table in `loose-ends.md` goes away: a generated table would clash again. `/kit:loose-ends` shows the list.
- Changed during apply: the plan first moved `loose-ends.md` into one file per item on the first write. A test showed that two branches each doing the move together with their own edit create the same file names with different contents, which git can't merge. Keeping the old file read-only fixes that and is simpler. The cost: the old file stays, and its table can show an old state. `/kit:loose-ends` shows the true list.
- A teammate still on an old kit rewrites `loose-ends.md`, which the new kit never writes, so there's no file conflict, but items they add there can take an ID already used in the folder (a clash, found and fixed like any other). Accepted at ready: everyone on a team updates the kit together, and the 2.7.0 CHANGELOG says so.

### D2 One file per new drift entry
`addDrift` writes `roadmaps/drift/<date>-<HHMMSSmmm>-<6 hex>.md` holding the one table row it appends today. The time part only goes up within a day, so one person's entries keep the order they were written (found in the group review). A date that isn't YYYY-MM-DD is refused, so nothing is written outside the folder. The parser (`drift` in the roadmap read, line 175) reads `drift-log.md` rows and then the folder, sorted by date. The union line stays for the old file. The drift template keeps its header, and the report says nothing new.

### D3 Short IDs, duplicates fixed after a merge
- Loose ends: `list` (and the skill) name every ID held by two items. `renumber --id L56 [--file <path>]` gives the later item (by main's own git history, then the added date, then the file name) the next free ID and a `was` field. An old item (in `loose-ends.md`, or its `<ID>.md`) is always the earlier one and keeps its ID. "Main" is `main`, else `master`, else the remote's default branch, so the answer is the same on any branch. An item not on main yet counts as the latest. Two old rows with one ID (only possible from a hand-resolved merge of the old file) can't be renumbered, because the kit never writes that file: `renumber` says to fix it from git.
- Main's own history (found in the trial, 7.1): it follows the first parent, except at a commit git made by merging main into a branch ("Merge branch 'main' into x", "Merge remote-tracking branch 'origin/main' into x", or git pull's "Merge branch 'main' of <url>"). There main's own line is the second parent. Without this, a person who merged main into their branch and then pushed it to main made their own item look first, so the wrong person's number changed. A pull request merged on GitHub keeps main as the first parent and needs no exception. With three or more items on one ID, each `renumber` takes the next to arrive, so it runs once per later item, and the messages say so.
- Fixed at verify: the arrival of a milestone is the oldest add of its file in `milestones/` or `done/`, so finishing it is never an arrival. Main's log is read with a large output limit, so a long history still decides. Only the real main branch's name counts as "main merged in" (`x/main` is an ordinary branch). Two Order lines for one ID share its files out, one each. `renumber` lists the milestones whose `after:` or `before:` still name the old ID (`still names M32: ...`) and changes none of them. A file with git's conflict markers is refused with "fix it from git", never read as one side. Every command that records a dated entry checks the date before it writes anything.
- Milestones: `check` adds a finding for two files with one ID. `renumber --id M32 --file <path>` rewrites the frontmatter id, renames the file (`m33-<slug>.md`), changes the `## Order` line for that file, and adds a dated Notes line `- <date> was M32 (renumbered after a merge)`. IDs and anchors match without case, as elsewhere in the roadmap. An Order line stands for every file with its ID, so after a merge both milestones of a duplicate get a row until one is renumbered. Links and loose-end `blocks` that named `M32` stay: they keep meaning Alice's milestone, and the `was` note explains the rest.
- The roadmap skill's "IDs never change" rule gets the one exception.
- Confirmed at ready: mentions of the old ID elsewhere (a PRD's or proposal's Milestone line, a loose end's `blocks`, a session track) are left as they are. Renumber stays small, and the `was` note explains it.

### D4 Adding a milestone leaves roadmap.md alone
Today `add` writes a line under `## Order`, so two people adding at once conflict. Now `add` writes only the milestone file, with `after: <ID>` (or `before`) in its frontmatter. The roadmap read places milestones missing from `## Order` by that field, several at one spot in ID order. `order` writes the full list and clears the fields. Only `roadmap.mjs` reads the order (checked 2026-12-23), so no other script changes.
- The very first milestone of a roadmap has nothing to stand after, so `add` writes it under `## Order`. Two people starting the same empty roadmap at once is rare, and git asks a person.
- Renumbering: of two Order lines for one ID, the second becomes the new ID. With one line, it stays the other milestone's, and the renumbered one gets `after: <old ID>` so it stands next to it.
- An `after` or `before` that names no known milestone (a typo, a renumber) puts the milestone at the end of the list, and `check` names the unknown ID as a finding (decided at ready).
- Two people reordering at once still conflict in `## Order`. That is a real disagreement, two orders where one is needed, and git asks a person, like two edits to the same line of code. The heads-up (D5) then tells the other person.

### D5 Heads-up from git only
A shared helper, its own module `heads-up.mjs` (status.mjs already imports next.mjs, so a helper in either would make them import each other), used by `next.mjs` and `status.mjs`: find main as `origin/HEAD`'s target, else `origin/main`, `origin/master`, `main`, `master`. On that branch itself, or with none, return nothing. Otherwise `base = git merge-base HEAD <main>`, then `git diff --name-status <base> <main> -- <knowledge>/roadmaps`:
- `roadmap.md` with a changed `## Order` section: "M6 moved before M7" from comparing the two Order lists, else "the order changed".
- a changed or added milestone file: "M4 <title> changed" or "M32 <title> added".
- new drift files or rows: "new drift entry <date>: <what>".
Sorted with the session's track first (`resolveTrack`), at most 3, then "and N more". No fetch, nothing written. Uses the existing `locate('git')`.
- From the group review: no rename guessing and unquoted names in the diff, so a deleted milestone plus a similar new one stay two lines and non-ASCII file names are read. A file removed and one added with the same ID (a move to `done/`) reads as "changed". With one active milestone and no track shown, that milestone still sorts first. Right after a clone the hint says git fetch hasn't run in this copy yet.
- Fetch hint (decided at ready): when main is a remote branch and `.git/FETCH_HEAD` is missing or more than a day old, one line says main may be out of date and suggests `git fetch`. In a worktree, FETCH_HEAD is read from the common git folder (`git rev-parse --git-common-dir`). The hint is the same line whether or not there are heads-up lines, and it counts toward none of the 3.

### D6 Generated pages in conflict
`next.mjs` reads `git diff --name-only --diff-filter=U`. When it lists `<knowledge>/docs/index.html` or the reports page, the first suggestion is to rebuild it with its command (`docs.mjs build` or `report.mjs build`) and `git add` it.
- From the group review: in a project with a docs page the reports page conflict also gets `docs.mjs build`, since the reports live in the docs page and its build removes the old reports page. A knowledge folder at the project root is matched too. The rebuild step keeps the session's track line.

### D7 Solo projects
Every reader sees the same items, IDs and order as before. The visible differences: `loose-ends.md` becomes a folder, and a new drift entry or milestone place lives in its own file. Tests compare the output of `next`, `status` and the roadmap report on a fixture before and after.

## Risks / Trade-offs

- [A reader missed in D1 or D2 shows too few items] -> every reader goes through `readLooseEnds` and the roadmap read, and a test lists the files that read `loose-ends.md` or `drift-log.md` directly.
- [Renumbering touches an ID someone already used in a commit] -> the `was` note, and renumbering only on a yes.
- [The heads-up picks the wrong main] -> nothing shown when unsure. The trial covers a clone with `origin/HEAD` and one without.
- [The GitHub union claim is wrong] -> it then only matters less: new entries are files anyway. The trial's real pull request checks it.

## Migration Plan

Old drift rows stay in `drift-log.md`. `loose-ends.md` stays as it is and is only read. Changed old items and new items are files in `loose-ends/`. Rollback: older kits don't read the folders, so items added there would be invisible to them. Named in the CHANGELOG, together with: everyone on a team updates the kit at the same time.

## Open Questions

None.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-23. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | changes file formats other scripts rely on: loose-end storage, drift entries, milestone placement; 5 scripts and 4 skills read them |
| Undo | high | new loose ends go into a folder, which reverting the kit's commits doesn't undo and older kits can't read |
| Safety | low | no secrets, permissions or network writes; the heads-up only reads git |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Group review because:** reach rated high; undo rated high; 7 task groups

<!-- kit-safeguards-data {"date":"2026-12-23","ratings":{"reach":{"level":"high","why":"changes file formats other scripts rely on: loose-end storage, drift entries, milestone placement; 5 scripts and 4 skills read them"},"undo":{"level":"high","why":"new loose ends go into a folder, which reverting the kit's commits doesn't undo and older kits can't read"},"safety":{"level":"low","why":"no secrets, permissions or network writes; the heads-up only reads git"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"groupWhy":"reach rated high; undo rated high; 7 task groups"} -->
