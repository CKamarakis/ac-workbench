## Context

`next.mjs` `outsideChange` points at `roadmap.current` (the first active milestone). `status.mjs` already lists every active milestone in Now (M18). Nothing ties a session to one of them. PRD: `knowledge/prds/agent-tracks.md`.

## Decisions

- **D1 Where the track lives.** `<git-dir>/kit-track` (`git rev-parse --git-dir`), one line: a milestone ID or an explore slug. Each worktree has its own git dir, so the file is per worktree, never committed, and needs no gitignore entry.
- **D2 How a track is found.** In order: `--track` on the command line, the remembered file, the current branch named in a milestone's `branches` or `changes` link, then the only active milestone when there is exactly one. Otherwise unknown.
- **D3 Unknown with 2+ active milestones.** `/kit:next` (no change named) returns a `choose` step listing the active milestones; the skill asks once and runs `roadmap.mjs track --set <ID>`. One active milestone: today's behaviour.
- **D4 Next on a milestone track.** Active changes linked to the track are the ones next works on; other changes are left to their own tracks. With none, the track's first open task is next, prefixed "For <ID>:"; the last open task says so; no open task: say so, list the other tracks, and ask the user what to pick (no automatic move to the next milestone). Open explores are skipped on a milestone track; an explore track is the same as `--explore <slug>`.
- **D5 Off-track notes and Now per track.** `note --id <ID> --text` adds `- <date> <text>` under the milestone's `## Notes`. `now --id <ID> --text` sets one `Now:` line there. Only that milestone's file changes, so worktrees on different tracks don't clash.
- **D6 Drift log merges.** `roadmaps/.gitattributes` with `drift-log.md merge=union`, written by `new` and by any write that appends to the drift log. Git honours a `.gitattributes` in a subfolder.
- **D7 Policy.** The routing block gains one rule: stay on the session's track, the user's word wins at once, off-track work gets a note afterwards, never a stop. Reordering the roadmap stays the user's.

## Risks / Trade-offs

- A remembered track goes stale: every next answer names its track, and `track --clear` or "you're on X" fixes it.
- `merge=union` can reorder rows or keep duplicates; acceptable for a log, revisit after the trial (M28 T3).
- Claude Code agent teams are out of scope (experimental, lead-driven).

## Safeguards

Reach medium (shared scripts next/status/roadmap), undo low, safety low: unit tests, smoke, review at verify. No worktree (one agent, short build).
