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
New items go to `<knowledge>/loose-ends/<added>-<6 hex>.md`: a heading with the ID and text, then the item as JSON in the same data comment shape as today (`<!-- kit-loose-end {...} -->`). `readLooseEnds` returns the old file's items plus every folder item. The next ID is the highest ID across both, plus one, so `state.next` is no longer the source of the next ID. An update writes only that item's file. On the first write, `loose-ends.md` is moved: each item to `<knowledge>/loose-ends/<ID>.md`, rendered the same way on every machine, then the old file is removed. Two people who both move it on their own branches create the same files, which git merges without a conflict.
- Why a random part and not the ID in the file name: two branches that both take `L56` then create two different files, so git never sees a clash.
- The human-readable table in `loose-ends.md` goes away: a generated table would clash again. `/kit:loose-ends` shows the list.
- If one branch moved the file and another, still on an old kit, added to `loose-ends.md`, git reports that the file was removed on one side. The next write moves the added item too.

### D2 One file per new drift entry
`addDrift` writes `roadmaps/drift/<date>-<6 hex>.md` holding the one table row it appends today. The parser (`drift` in the roadmap read, line 175) reads `drift-log.md` rows and then the folder, sorted by date. The union line stays for the old file. The drift template keeps its header, and the report says nothing new.

### D3 Short IDs, duplicates fixed after a merge
- Loose ends: `list` (and the skill) name every ID held by two items. `renumber --id L56 [--file <path>]` gives the later item (git: the commit that first added its file on the current branch's history, `git log --diff-filter=A --format=%ct`; else the added date; else the file name) the next free ID and a `was` field. An old item in `loose-ends.md` can be the later one too.
- Milestones: `check` adds a finding for two files with one ID. `renumber --id M32 --file <path>` rewrites the frontmatter id, renames the file (`m33-<slug>.md`), changes the `## Order` line for that file, and adds a Notes line `was M32 (renumbered <date> after a merge)`. Links and loose-end `blocks` that named `M32` stay: they keep meaning Alice's milestone, and the `was` note explains the rest.
- The roadmap skill's "IDs never change" rule gets the one exception.

### D4 Adding a milestone leaves roadmap.md alone
Today `add` writes a line under `## Order`, so two people adding at once conflict. Now `add` writes only the milestone file, with `after: <ID>` (or `before`) in its frontmatter. The roadmap read places milestones missing from `## Order` by that field, several at one spot in ID order. `order` writes the full list and clears the fields. Only `roadmap.mjs` reads the order (checked 2026-12-23), so no other script changes.
- Two people reordering at once still conflict in `## Order`. That is a real disagreement, two orders where one is needed, and git asks a person, like two edits to the same line of code. The heads-up (D5) then tells the other person.

### D5 Heads-up from git only
A shared helper in `status.mjs` (used by `next.mjs` too): find main as `origin/HEAD`'s target, else `origin/main`, `origin/master`, `main`, `master`. On that branch itself, or with none, return nothing. Otherwise `base = git merge-base HEAD <main>`, then `git diff --name-status <base> <main> -- <knowledge>/roadmaps`:
- `roadmap.md` with a changed `## Order` section: "M6 moved before M7" from comparing the two Order lists, else "the order changed".
- a changed or added milestone file: "M4 <title> changed" or "M32 <title> added".
- new drift files or rows: "new drift entry <date>: <what>".
Sorted with the session's track first (`resolveTrack`), at most 3, then "and N more". No fetch, nothing written. Uses the existing `locate('git')`.

### D6 Generated pages in conflict
`next.mjs` reads `git diff --name-only --diff-filter=U`. When it lists `<knowledge>/docs/index.html` or the reports page, the first suggestion is to rebuild it with its command (`docs.mjs build` or `report.mjs build`) and `git add` it.

### D7 Solo projects
Every reader sees the same items, IDs and order as before. The visible differences: `loose-ends.md` becomes a folder, and a new drift entry or milestone place lives in its own file. Tests compare the output of `next`, `status` and the roadmap report on a fixture before and after.

## Risks / Trade-offs

- [A reader missed in D1 or D2 shows too few items] -> every reader goes through `readLooseEnds` and the roadmap read, and a test lists the files that read `loose-ends.md` or `drift-log.md` directly.
- [Renumbering touches an ID someone already used in a commit] -> the `was` note, and renumbering only on a yes.
- [The heads-up picks the wrong main] -> nothing shown when unsure. The trial covers a clone with `origin/HEAD` and one without.
- [The GitHub union claim is wrong] -> it then only matters less: new entries are files anyway. The trial's real pull request checks it.

## Migration Plan

Old drift rows stay in `drift-log.md`. `loose-ends.md` is moved into one file per item on the first loose-end write after the update. Rollback: older kits don't read the folders, so items added there would be invisible to them. Named in the CHANGELOG.

## Open Questions

None.
