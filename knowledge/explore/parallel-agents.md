---
title: Parallel agents on one roadmap
sources:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
prd: prds/agent-tracks.md
---

# Parallel agents on one roadmap

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Each session works on one track. /kit:next answers 'next for my track', not the roadmap's single current milestone
- When the track is out of tasks, or only small ones are left, the agent asks the user what to pick next
- The user's word wins. A change of mind or a quick bug fix off the track goes ahead without stopping, and the agent notes it in one line afterwards to keep things tidy
- The drift log becomes a record, not a gate. Reordering the roadmap stays the user's decision
- How a session knows its track: the user names it once and the kit remembers it in a small gitignored file in that worktree. Otherwise it's read from the worktree's branch, through its change, to the milestone. If neither is known, the agent asks once
- Build order: B first (tracks own their state: each milestone file holds its own Now line, roadmap.md shows a summary built from the tracks, each agent edits only its own milestone file), then C (several people: an owner per track, Waiting on you per person, roadmap edits that merge cleanly)
- Found in the kit: the strict 'work only on Now' rule is only in ac-workbench's CLAUDE.md, not the kit's template. /kit:next with no active change always points at the one current milestone (next.mjs outsideChange). /kit:status already lists every active track (M18)
- Try it on real use after it's built and review how it went
- Claude Code's agent teams (experimental, off by default, run by one lead session with a shared task list) don't replace tracks: the user runs separate sessions in worktrees over days. Note it in the PRD and look again when it leaves experimental (code.claude.com/docs/en/agent-teams.md)
- Q1: Off-track notes go in the track's own milestone file, which only that track's agent edits. drift-log.md keeps the rare roadmap-level decisions, with git's merge=union as a safety net. No fragments tool (practice: one file per entry as in towncrier and GitLab, or merge=union)
- Q2: Default, unverified (no published rule found): the agent asks when the track has no open task left, and mentions when one is left so the user can line up what comes after. Tune after the trial
- Q3: The user doesn't think Acme's CLAUDE.md has such a rule. Not checked; the user can ask an Acme session
- Q4: In the same change: ac-workbench's CLAUDE.md and drift rules are updated together with the kit, so both say the same thing

## Open questions

