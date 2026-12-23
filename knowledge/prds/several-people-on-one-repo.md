---
title: Several people on one repo
status: Building
sources:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
change: several-people-on-one-repo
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
- Built now anyway (user's choice, 2026-12-23): it's small, M28 is fresh, and it should be ready before a second person arrives.

## Goals and success measures

- **Goal:** two to four people use the kit on one repo without the kit's files causing merge conflicts or duplicate IDs, and each hears when the plan changed under them.
- **Measure:** in a test with three fake people (three clones with their own git names, sharing one bare repo in `../temp`), each adds loose ends, drift entries and a milestone on their own branch, and every merge (local, and one real pull request merged on a throwaway private GitHub repo, deleted after) has no conflict in kit files and no duplicate ID. Yes or no.
- **Measure:** after one person reorders milestones on main, `/kit:next` on another person's branch names the change in one line. Yes or no.
- **Must not get worse:** a solo project. It works exactly as today, existing IDs and links keep working, and nothing new has to be set up.

## Scope

**In:**
- Drift entries and loose ends stored so parallel adds never touch the same file. Old drift rows stay in `drift-log.md`, since nobody edits them. Old loose ends move once into one file each, named by their ID, so two people editing different old items don't clash either. `/kit:loose-ends` shows the list in the chat, with no generated page that could clash.
- Adding a milestone leaves `roadmap.md` alone: the new milestone's file says where it goes (`after: M31`), and a reorder writes the full order. Two people reordering at once is a real disagreement, and git asks a person, like two edits to the same line of code.
- IDs stay short numbers (L56, M32). Files are not named by their ID, so two branches never create the same file, and a duplicate ID after a merge is found: the one added later on main gets the next free number and keeps a "was L56" line, so old references still lead to it. Done on a yes, by whoever runs the check.
- Existing records keep working: current IDs and links don't change.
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
- Given Alice and Bob each add a loose end on their own branch, when both branches are merged, then there is no conflict and both loose ends are listed. If both took the same ID, `/kit:loose-ends` (and `roadmap.mjs check` for milestones) names the clash and, on a yes, gives the one added later on main the next free number with a "was L56" line.
- Given today's `loose-ends.md`, when the updated kit first writes a loose end, then every old item moves to its own file with every field kept, and two people doing it on their own branches produce the same files.
- Given Alice closes L12 and Bob closes L30 on their own branches, when both are merged, then there is no conflict.
- Given Alice and Bob each add a drift entry on their own branch, when both are merged through a pull request (no union merge), then there is no conflict and both entries are in the drift log.
- Given Alice and Bob each add a milestone on their own branch, when both are merged, then there is no conflict, both milestones show in the order after the one they were added after, and `roadmap.mjs check` names any duplicate ID and offers to renumber the newer one.
- Given Alice and Bob each reorder the milestones differently on their own branch, when both are merged, then git asks a person to choose, since there can be only one order.
- Given a project with today's `loose-ends.md`, `drift-log.md` and IDs, when the kit is updated, then every existing item, ID and link still works, and nothing has to be moved by hand.
- Given the docs page or reports page clashes in a merge, when the user asks the kit what to do (or `/kit:next` sees the conflict), then it says to rebuild the page instead of merging it.

**Heads-up when the plan changed**
- Given anything in the roadmap changed on main after Alice's branch started (the order, a milestone file, a new drift entry), when she runs `/kit:next` or `/kit:status`, then she sees at most 3 lines naming the changes, her session's track first when one is set. The lines keep showing until she updates her branch from main.
- Given Bob reordered milestones on main after Alice's branch started, when Alice runs `/kit:next` or `/kit:status` on her branch, then she sees one line naming the change and the drift entry, for example "Since you branched, M6 moved before M7 (drift 2026-12-28)".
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
| A renumbered ID is already named in a commit or an open branch | someone looks up L56 and finds a different item | the renumbered item keeps a "was L56" line, and the check names both |
| Moving loose ends or drift entries to one file each breaks links, scripts or the docs page | tests, smoke, or an old link in a report doesn't resolve | keep reading the old file as it is, write new entries the new way |
| The heads-up compares against the wrong base (no `main`, a fork, a stale fetch) | false or missing lines in the trial | say nothing when the base can't be found, and mention fetching |
| GitHub's merge ignoring union merge is wrong or changes | the trial's real pull request merges the old drift log cleanly | it only matters for the old drift log, since new entries are files anyway |

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

-
