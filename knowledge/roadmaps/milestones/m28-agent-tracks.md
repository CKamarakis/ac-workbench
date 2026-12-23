---
id: M28
title: Agent tracks
status: active
notes:
  - notes/2026-12-18-parallel-agents-and-the-single-now.md
prd:
  - prds/agent-tracks.md
changes:
  - agent-tracks
---

Several agents work on separate tracks of one roadmap: each session knows its track, next stays on it, and the user's word wins

## Tasks

- [x] T1 PRD from the explore record parallel-agents (done 2026-12-18)
- [x] T2 Build it: session track, next for my track, a Now line per track, off-track notes in the track's file, this repo's CLAUDE.md and drift rules updated (done 2026-12-18)
- [x] T3 Trial on Acme with 2-3 agents in worktrees, then review how it went (done 2026-12-23)

## Notes

Now: Kit 2.3.1 shipped (verified, archived); next T3 trial on Acme with 2-3 agents in worktrees
- 2026-12-19 Before the T3 trial, ask an Acme session: 'Read CLAUDE.md and any rules files. Does anything tell you to work only on the roadmap's Now or current milestone, or to stop and ask before working on something else? Quote the lines and their file, or say there are none.' (explore Q3, not checked yet)
- 2026-12-19 Off track: loose-ends cleanup on branch loose-ends-fixes (kit 2.3.2): fixed L28, L32, L33, L37 (change roadmap-clear-resume) and L38, moved L22, L36 and L39 to M20, dropped L8
- 2026-12-19 Off track: second loose-ends batch on loose-ends-fixes (kit 2.3.3): fixed L41 (change smoke-check-content), L42 and L43
- 2026-12-20 Off-track: spec cleanup, all 26 specs pass openspec validate --strict (40 long requirements shortened, details moved into scenarios, 2 Purpose lines written)
- 2026-12-23 T3 trial on Acme: 10 of 10 PRD requirements pass (evals/trials/m28-t3-agent-tracks-trial.md). Finding 1, the off-track note left uncommitted, fixed in kit 2.6.4 (OpenSpec off-track-note-commit)
