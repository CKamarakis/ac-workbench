# M29: several people on one repo (2026-12-25)

Kit 2.7.0 (scripts loaded from the change's worktree). Two trials, both seeded from the solo test fixture (`tests/kit/fixtures/solo/make.mjs`), a project in the 2.6 format with `loose-ends.md`, `drift-log.md` and three milestones.

- **7.1, three people, plain git.** A bare repo and three clones in `../temp` (Alice, Bob, Carol, each with their own git name). Each added a loose end, a drift entry and a milestone on their own branch. Carol also closed old item L1 and ticked M2 T2. Then in turn: fetch, `next`, merge `origin/main` into the branch, push it to main.
- **7.2, two people, real pull requests.** A throwaway private GitHub repo. Alice and Bob each opened a pull request. Alice's was merged on GitHub first, then Bob fetched and ran `next`, then his was merged. The repo was deleted after.

## Results against the PRD

| PRD requirement | Result |
|---|---|
| Kit files never conflict between people | Pass. No merge conflict in either trial: three local merges and two pull requests GitHub called mergeable |
| New loose ends and drift entries are one file each | Pass. 3 loose-end files and 3 drift files on main after 7.1. `loose-ends.md` and `drift-log.md` were never written |
| Changes to old items merge too | Pass. Carol's closed L1 and ticked M2 T2 came through |
| A duplicate ID is named | Pass. "L4 is held by 3 items" and "M4 is used by 3 milestones", with every text and file |
| On a yes, the later one gets the next free number with a `was` note | Pass after a fix (below). Alice kept L4 and M4, Bob got L5 and M5, Carol L6 and M6, each with "was L4" |
| Heads-up names what changed on main | Pass. Bob saw Alice's drift entry and "M4 Alice export added". Carol saw 3 lines ending ", and 1 more" |
| The check is clean after renumbering | Pass. No duplicate left, and M4, M5 and M6 in order |
| Solo projects unchanged | Pass, in the solo test (6.1), not in these trials |

## Findings

1. **Fixed: the wrong item kept its number after "merge main in, then push".** In 7.1 the kit first kept Carol's L4 and M4, and renumbered Alice's, though Alice reached main first. When a branch merges main and is then pushed to main, git's first-parent line follows the branch, so the last person's item looked oldest. Now the kit follows main's own side at commits git made by merging main into a branch ("Merge branch 'main' into x", "Merge remote-tracking branch 'origin/main' into x", git pull's "Merge branch 'main' of ..."). Pull requests merged on GitHub were right before and after (7.2).
2. **Fixed: wording with three or more.** "Renumber the later one" now says "Renumber the 2 later ones, one run each" when three items share an ID. Each run now takes the next to arrive, so new numbers follow the order the items reached main.
3. **Clones with different line-ending settings rewrite whole files.** The first 7.1 run cloned with Windows' global `core.autocrlf=true`, and every touched file was rewritten with other line endings. That gave false "M1 Setup changed" heads-up lines and a conflict in a milestone file. With `core.autocrlf=false` in every clone it was clean. This is a git setting, not the kit, but a team should use one setting. A `.gitattributes` with `* text=auto` is the usual fix (unverified for this kit's files).
4. **Watch: "Now may be stale" once per merge commit.** `check` printed it twice after 7.1's merges. It's a tidy-up line and never blocks, but with many merges it may get noisy.
5. **Watch: a merge with a custom message.** The "merge main in" rule reads git's own message. A person who rewrites that message gets the old first-parent answer. Rare, and the `was` note still says what happened, so it's left as it is.

## Not covered

- Two people reordering at once: a real conflict by design (D4), covered by a unit test, not by these trials.
- The heads-up's fetch hint: covered by unit tests, not seen here because both trials fetched first.
