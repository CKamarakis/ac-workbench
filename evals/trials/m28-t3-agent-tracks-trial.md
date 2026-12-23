# M28 T3: agent tracks on Acme (2026-12-23)

Kit 2.6.3 (loaded from this repo), headless `claude -p` sessions on a clone of Acme in `../temp`, origin removed. Acme has three active milestones (M1, M6, M7) and a paused one (M4). Three worktrees, each its own session chain:
- **wt-a**, branch `trial-a`, linked to nothing
- **wt-b**, a branch named after a change linked to M7
- **wt-c**, branch `trial-c`, M4 named by the user

Before the trial (explore Q3): nothing in Acme's CLAUDE.md or rules tells an agent to work only on Now or to stop before other work.

## Results against the PRD

| PRD requirement | Result |
|---|---|
| No track, 2+ active milestones: asks once | Pass. wt-a listed M1, M6 and M7 and asked which, then stopped |
| The answer is remembered for the worktree | Pass. A new session in wt-a answered for M1 without asking |
| "You're on M6 now" switches with no other question | Pass. Next was M6 T3 |
| Branch linked to a change: no question | Pass. wt-b answered "For M7" at once |
| Every answer starts with its track | Pass in all 7 next answers |
| Next stays on track | Pass. Every next named a step on its own track |
| One open task: says it's the last | Pass. wt-c on M4: "it's the last open task on M4" |
| Off-track fix goes ahead, one note line, no drift entry | Pass. The fix was made and committed, and one dated line went under M7's Notes |
| Two worktrees' Now lines merge without conflict | Pass. Both kept, and the report's Now lists both |
| Two drift rows merge, both kept | Pass. `merge=union` is set on drift-log.md |

## Findings

1. **The off-track note was left uncommitted.** Asked to "commit it on this branch", the agent committed only the fix and left the note for the next M7 commit. It said so. Small: the note isn't lost, but a merge before the next commit leaves it out.
2. **An active change not linked to the milestone.** In wt-b the script's next pointed at M7 T2, while a planned change with no milestone link was the real next step. The agent noticed, said so, and offered to link it. Working as designed: `check` lists unplanned work.
3. **A false "possible track mismatch" hint** in wt-a, because every trial branch starts on the same commit. A trial setup effect, not a kit problem.

## Cost

10 sessions: about 1.40M cached tokens read, 133k written, 6.4k output.

## Not covered

- A real user steering live sessions over days. Headless sessions answer one prompt each, so "the user never has to repeat 'do the other thing'" is checked only for single turns.
- One active milestone ("nothing changes from today"): covered by tests, not part of this trial.
