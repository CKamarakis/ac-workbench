---
title: Several people on one repo
status: Draft
sources:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

Today the kit assumes one person running several agents. When a second person (up to 3 or 4) works on the same repo, each on their own branch, git and pull requests handle the code. But the kit's own shared files clash:
- `knowledge/loose-ends.md` keeps every item in one data line with a shared counter. Two people adding a loose end on their own branches always get a merge conflict on that line, and both items get the same ID.
- New milestone IDs are "highest + 1", so two people adding a milestone at the same time both get the same ID.
- `drift-log.md` merges cleanly only in local merges. GitHub's merge button ignores the union setting (community report, unverified against GitHub's docs).
- Someone can reorder milestones or change the scope of yours while you work on a branch, and nothing tells you.

The bet: if the kit's files never conflict and a branch hears about plan changes, a few people can share a kit project without stepping on each other, with no tracking system on top of normal git practice.

## Users

- A solo builder adding one more person to a project, then at most 3 or 4. Each person works on their own branch, with their own agents, and merges through pull requests or locally.
- Nobody does this yet. Assumption: the first real second person comes through the M14 outside test.

## Goals and success measures

- **Goal:** two to four people use the kit on one repo without the kit's files causing merge conflicts or duplicate IDs, and each hears when the plan changed under them.
- **Measure:** in a test with three fake people (three clones with their own git names, sharing one bare repo in `../temp`), each adds loose ends, drift entries and a milestone on their own branch, and every merge (local, and the pull-request style merge without union) has no conflict in kit files and no duplicate ID. Yes or no.
- **Measure:** after one person reorders milestones on main, `/kit:next` on another person's branch names the change in one line. Yes or no.
- **Must not get worse:** a solo project. It works exactly as today, existing IDs and links keep working, and nothing new has to be set up.

## Scope

**In:**
- Drift entries and loose ends stored so parallel adds never touch the same file.
- IDs stay short numbers (L56, M32). Files are not named by their ID, so two branches never create the same file, and a duplicate ID after a merge is found and the newer one renumbered.
- Existing records keep working: today's `drift-log.md` stays as it is and only new entries are written as files. Current IDs and links don't change.
- A one-line heads-up in `/kit:next` and `/kit:status` when the plan changed since your branch started.
- Generated pages (the docs page, the reports page) that clash in a merge: the kit says to rebuild them, not merge them by hand.

**Out (and why):**
- Owners, a list of people, "who's on it", per-person views: they go stale when people get sick or switch, and git already shows who did what.
- Locks or claiming a milestone: separate clones can't enforce them (Backlog.md says the same), and at 3-4 people talking is enough.
- Code conflicts: branches, pull requests and reviews already handle them.
- Permissions or a server: the kit stays files in git.
- Agents with different roles: a separate idea, `notes/2026-12-23-agents-with-roles.md`.

## Requirements

**Kit files merge without conflicts**
- Given Alice and Bob each add a loose end on their own branch, when both branches are merged, then there is no conflict and both loose ends are listed. If both took the same ID, `/kit:loose-ends` (and `roadmap.mjs check` for milestones) names the clash and renumbers the newer one, on a yes.
- Given Alice and Bob each add a drift entry on their own branch, when both are merged through a pull request (no union merge), then there is no conflict and both entries are in the drift log.
- Given Alice and Bob each add a milestone on their own branch, when both are merged, then there is no conflict in the milestone files, and `roadmap.mjs check` names any duplicate ID and offers to renumber the newer one.
- Given a project with today's `loose-ends.md`, `drift-log.md` and IDs, when the kit is updated, then every existing item, ID and link still works, and nothing has to be moved by hand.
- Given the docs page or reports page clashes in a merge, when the user asks the kit what to do (or `/kit:next` sees the conflict), then it says to rebuild the page instead of merging it.

**Heads-up when the plan changed**
- Given Bob reordered milestones on main after Alice's branch started, when Alice runs `/kit:next` or `/kit:status` on her branch, then she sees one line naming the change and the drift entry, for example "Since you branched, M6 moved before M7 (drift 2026-12-28)".
- Given the milestone Alice works on had its scope changed on main since her branch started, when she runs `/kit:next`, then the line names that milestone.
- Given nothing in the roadmap changed on main since the branch started, then no line is shown.
- The heads-up reads git only. Nothing is stored about who saw what.

**Solo projects**
- Given a solo project on main, when the kit is updated, then the output of `/kit:next`, `/kit:status` and `/kit:roadmap` is the same as before, and IDs look the same as today.

## UX notes and assets

- The heads-up is one line at the top of `/kit:next` and `/kit:status`, naming what changed and the drift entry. Nothing to answer.
- Test setup: one bare repo in `../temp` stands in for GitHub, and three clones with their own `user.name` and `user.email` play Alice, Bob and Carol, each with headless agent sessions, like the M28 trial.

## Risks

| Risk | How we'd notice | What we'd do |
|---|---|---|
| New ID shape is harder to say and type than L56 or M32 | IDs in chat and commit messages feel clumsy in the trial | Keep short numbers and fix clashes after a merge instead |
| Moving loose ends or drift entries to one file each breaks links, scripts or the docs page | tests, smoke, or an old link in a report doesn't resolve | keep reading the old file as it is, write new entries the new way |
| The heads-up compares against the wrong base (no `main`, a fork, a stale fetch) | false or missing lines in the trial | say nothing when the base can't be found, and mention fetching |
| GitHub's merge ignoring union merge is wrong or changes | the trial's pull-request style merge behaves differently | it only matters for the drift log, which becomes one file per entry anyway |

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

- When a duplicate ID is found after a merge, which one is renumbered, by whom, and what happens to references to the old ID in commits, PRs and drift entries? (Risks row 1 still names a new ID shape that Scope dropped.)
- Heads-up: with no tracks or owners in scope, how does `/kit:next` know which milestone is yours, which edits count as a change (also ones with no drift entry), and does the line keep showing until you merge or rebase main?
- What happens to today's `loose-ends.md`, and where does a person read the whole drift log and loose-ends list once they're spread across files, without a combined page that clashes in merges?
- Have parallel worktree sessions in this repo or in Acme already produced these conflicts or duplicate IDs? If not, what makes this worth building before M14 brings a real second person?
- How does the test reproduce GitHub's merge button: should one merge in the trial go through a real pull request on a throwaway GitHub repo?

## Review findings

- kept: Scope + Requirements (IDs) | renumbering breaks references, newer undefined, stale risk row | which one, by whom, references?
- kept: Requirements (Heads-up) | how is my milestone known, what counts as a change, how long it shows | ?
- kept: Scope / UX notes | loose-ends.md fate and where to read the full list | ?
- kept: Problem / Users | no real second person, no observed clash | why now?
- kept: Goals measure 1 | bare repo can't reproduce GitHub's merge button | real PR on a throwaway repo?
