---
title: Agent tracks
status: Building
sources:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
change: agent-tracks
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

When the user runs several agents on one project, each on a different part of the roadmap, every agent drifts back to the same item. On Acme after kit 2.2, three agents given three different jobs all kept proposing the same task, even after the user said "no, do the other thing". Asked for the status, each one answered with the roadmap's single Now. In this repo, a strict "work only on Now" rule stopped an explore the user wanted. The cost: the user can't work on Acme with more than one agent, and spends turns steering agents back.

The bet: if each session knows its own track and "next" stays on it, the user can run 2-3 agents side by side without steering them.

## Users

A solo builder (the kit's user) running 2-3 Claude Code sessions at once on one project, each on a different milestone, usually in separate worktrees, over several days. Several people sharing a roadmap is M29, not this PRD.

## Goals and success measures

- **Goal:** each agent stays on its own track without being told twice, and the user can switch it at any moment.
- **Measure:** in the trial (M28 T3), with 2-3 agents on Acme, "next" names a task from that agent's own track every time. The user never has to repeat "do the other thing".
- **Must not get worse:** a project with one active milestone works as it does today, with no extra questions.

## Scope

**In:**
- A session knows its track: the user names it once, or it's read from the branch through its change to the milestone. If neither works, the agent asks once.
- A track is a milestone, or an explore record with no milestone yet.
- `/kit:next` and `/kit:status` answer for the session's track first.
- When a track has no tasks left, the agent asks what's next. When one task is left, it says so.
- The user's word wins. Off-track work goes ahead without stopping and gets one line noted in the track's milestone file.
- Each milestone file holds its own Now line. `roadmap.md` shows a summary built from them.
- `drift-log.md` keeps roadmap-level decisions only, with `merge=union`.
- This repo's `CLAUDE.md` and drift rules are rewritten to match, in the same change.

**Out (and why):**
- Several people, owners per track and Waiting on you per person: M29.
- Claude Code's agent teams: experimental and run by one lead session. Tracks are for separate sessions over days. Look again when it leaves experimental (code.claude.com/docs/en/agent-teams.md).
- Agents messaging each other: not needed when each agent edits only its own files.

## Requirements

Knowing the track:
- Given a new session in a worktree whose branch belongs to a change linked to M28, when the user asks for next, then it answers for M28 without asking.
- Given a session with no change and no remembered track, and two or more active milestones, when the user asks for next, then the agent asks once which track this session is on and remembers the answer for that worktree.
- Given a session on track M28, when the user says "you're on M21 now", then the track changes to M21 with no other question.
- Every next answer starts with the track it's for ("For M28: ..."), so a wrong track is seen at once.

Next stays on track:
- Given track M28 with T2 and T3 open, when the agent finishes T2 and the user asks for next, then it names M28 T3 and not another milestone's task.
- Given track M28 with no open tasks, when the user asks for next, then the agent says M28 is out of tasks, lists the other tracks and asks what to pick.
- Given track M28 with one open task, when next names it, then it also says it's the last one.

Off-track work:
- Given a session on M28, when the user asks for an unrelated bug fix, then the agent does it without stopping or asking for a drift entry, and adds one line to M28's milestone file afterwards.

Shared files:
- Given two worktrees that each updated only their own milestone's Now line, when both branches merge, then there's no conflict.
- Given two branches that each added a row to `drift-log.md`, when they merge, then both rows are kept.
- With one active milestone, nothing changes from today.

## UX notes and assets

The track question, asked once per worktree: "Which track is this session on? M28 Agent tracks · M21 Code health · something else". The remembered track lives in the worktree's own git folder, so it is never committed and needs no gitignore entry (to confirm while building).

## Risks

| Risk | How we'd notice | What we'd do |
|---|---|---|
| The remembered track goes stale after the user moves on | next names an old track | every answer names its track, so one word corrects it |
| The track question gets annoying | the user sees it in most sessions | ask only with 2+ active milestones and no branch link |
| `merge=union` reorders or duplicates drift rows | rows out of date order after a merge | sort by date in `check`, or move to one file per entry |
| Only one project has tried it | - | review after the Acme trial (M28 T3) before calling it done |

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

- None. Decided by the agent on the user's request (2026-12-18): an explore with no milestone counts as a track, and the remembered track lives in the worktree's git folder.
