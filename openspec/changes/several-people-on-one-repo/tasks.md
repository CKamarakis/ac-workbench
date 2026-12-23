## 1. Loose ends, one file each

- [ ] 1.1 Tests first: an add writes a file in `<knowledge>/loose-ends/`; the first write moves `loose-ends.md` into one file per ID with every field kept, and two moves give identical files; the next ID is the highest plus one; an update writes only its item's file; two branches closing different items merge without a conflict
- [ ] 1.2 `loose-ends.mjs`: folder storage, the one-time move, next ID from the folder
- [ ] 1.3 Tests first: two items with one ID are named by `list`; `renumber` on the later one gives the next free ID and `was`
- [ ] 1.4 `loose-ends.mjs` `renumber` and the clash in `list`; the `/kit:loose-ends` skill asks once before renumbering
- [ ] 1.5 Readers (`design-system.mjs`, `lanes.mjs`, `next.mjs`, `roadmap.mjs`, `status.mjs`) go through `readLooseEnds`; a test finds direct reads of `loose-ends.md`

## 2. Drift entries, one file each

- [ ] 2.1 Tests first: a drift entry is a file in `roadmaps/drift/`; `drift-log.md` is unchanged; the report and check read both in date order
- [ ] 2.2 `roadmap.mjs` `addDrift` and the drift read

## 3. Milestone IDs

- [ ] 3.1 Tests first: `check` names two files with one ID; `renumber` changes the later one's frontmatter, file name, Order line and adds the `was` note, nothing else
- [ ] 3.2 `roadmap.mjs` check finding and `renumber`; the roadmap skill's IDs rule gets the exception
- [ ] 3.3 Tests first: `add` writes only the milestone file with `after`/`before`; the report places it; an unknown `after` ID goes at the end and `check` names it; two added after one milestone come in ID order; `order` writes the full list and clears the fields; two branches adding a milestone merge without a conflict
- [ ] 3.4 `roadmap.mjs` `add`, the order read and `order`

## 4. Heads-up

- [ ] 4.1 Tests first (a fixture repo with a main and a branch): order change, milestone file change, new drift entry, track first, more than 3, nothing changed, on main, no main, branch updated, fetch hint when the last fetch is over a day old
- [ ] 4.2 The helper in `status.mjs`, shown by `/kit:next` and `/kit:status` (scripts and skills)

## 5. Generated pages

- [ ] 5.1 Test first: a conflict in `knowledge/docs/index.html` makes `next` suggest the rebuild
- [ ] 5.2 `next.mjs` rebuild suggestion

## 6. Solo projects and release

- [ ] 6.1 Test: a solo fixture's `next`, `status` and roadmap report output is the same before and after, apart from the new folders
- [ ] 6.2 Evals for the loose-ends and roadmap skills (renumber asked once); `npm test`, `npm run evals`
- [ ] 6.3 Kit 2.7.0 (plugin.json, CHANGELOG with the rollback note and "everyone on a team updates the kit together"), `npm run smoke`

## 7. Trial

- [ ] 7.1 Three fake people (Alice, Bob, Carol) in `../temp`: one bare repo and three clones with their own git names, each adding loose ends, drift entries and a milestone on a branch, merged locally; record conflicts and duplicate IDs
- [ ] 7.2 One merge through a real pull request on a throwaway private GitHub repo, asked before creating it, deleted after
- [ ] 7.3 Trial notes in `evals/trials/`, M29 updated
