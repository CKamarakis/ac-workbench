---
title: Several people on one roadmap
sources:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
prd: prds/several-people-on-one-repo.md
---

# Several people on one roadmap

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Nobody else works on the kit's projects yet. Built for at most 3-4 people, starting with one more. Tested with fake people (Alice, Bob, Carol) in throwaway clones in ../temp sharing one bare repo; a real second person later through M14
- No owner per milestone: owners go stale when people get sick or switch. Instead 'who's on it' is worked out from git: the people who pushed commits for that milestone (its branches, changes or milestone file) in the last 14 days. Nobody types anything, and several names on one milestone is normal. Limit: work not pushed yet is invisible to others
- A person is a short handle, worked out from their git email, with an optional list of handles and emails in .claude/kit.json (the .mailmap pattern). With no list, a solo project works exactly as today
- Waiting on you: one shared list, each item can name a person; your items first, then everyone's
- Anyone can reorder milestones or change scope, and the drift log records who. When you next ask what's next or for the status, or start work on something whose scope changed, the kit tells you what changed since you last looked and who changed it
- One file per drift entry, so merges through GitHub pull requests don't conflict: GitHub's merge button ignores .gitattributes, so merge=union only works for local merges (community report, github.com/orgs/community/discussions/9288, unverified against GitHub's docs)
- Agents with different roles are a separate idea, saved as notes/2026-12-23-agents-with-roles.md for after M29
- Research (L6), 2026-12-23: Linear uses one assignee and one project lead; GitHub up to 10 assignees; Shape Up gives the team the scope and a betting table the order; Backlog.md keeps one file per task with an @handle and admits separate clones can't stop double claims; almost nothing published on several humans each running agents on one repo
- Replaces the earlier decisions on who's on it, handles and waiting per person: the minimum only. Git, branches and pull requests already handle code conflicts, so the kit adds no tracking: no owners, no list of people, no who's on it, no record of what someone last saw
- Minimum 1: the kit's own shared files never conflict between people. Found 2026-12-23: loose-ends.md keeps all items in one data line with a shared counter (every parallel add conflicts and both get the same ID), milestone IDs are highest + 1 (roadmap.mjs nextId, two people both get M32), drift-log.md merge=union works only for local merges. Drift entries and loose ends become one file each, and new IDs can't collide or a clash is fixed after the merge
- Minimum 2: a one-line heads-up from /kit:next and /kit:status when, since your branch started, someone reordered milestones or changed the scope of yours. It reads git only (your branch against main), nothing is stored
- Minimum 3: nothing else. A waiting item may name a person in plain words
- Q1: Not needed: no last-seen record and no who's-on-it window in the minimum
- Q2: Left to the PRD and design, as part of making drift entries one file each

## Open questions

- Q3 ID shape: new IDs that can't collide (a date plus a short random part), or keep short numbers like L56 and M32 and fix a clash after a merge (the backlog doctor --fix pattern)
