# Apply notes

## Group reviews

- 1. Ask right after the archive: 7 findings, 7 fixed. The hook now compares the change folders before and after the command instead of reading the command's text (design D1, D2).
- 2. Next and status: 7 findings. 5 fixed in the code (a git command next to a real archive, a change planned and archived in its worktree, ties on the same date, the worktree line without a close owner, and "own worktree" also written in design D4), 2 kept on purpose and written in the spec and design D5 (other tracks' changes, a named explore). 4 of the 5 edge cases fixed too. The fifth, a background archive, is in the design's risks.
- 3. Check it as a whole: 4 findings. 2 CHANGELOG lines corrected, 1 written in design D5, 1 left for the user (a pull request branch with no worktree, in the design's risks).

## Checks

- `npm run smoke`: 95 steps pass. `npm run evals`: no failures in any skill. The 3 new cases that judge wording are pending, like the kit's other judged cases.
- A real agent (`claude -p`, Haiku) in a throwaway kit project asked to close by itself after a plain `mv`, and after one whose later part failed.

## Timing

`/kit:next` on this repo, 2026-12-27, old and new in turn: old 12.2 and 13.0 s, new 13.2 and 12.6 s. The close check alone takes about 0.3 s. An earlier series before the change (7 runs) gave 12.0 to 17.7 s, so single runs vary a lot.

## Verify

- Round 1 (2026-12-27): tests pass, 17 findings (1 security, 3 spec, 8 code, 5 edge cases), all fixed with a failing test first. X5 was mostly right already and got its own test. Next, status and close now share one lookup, and next offers only what close can finish. The user accepted the narrower pull request rule.
- Round 2 (2026-12-27): the review of the fixes gave 8 findings (C9 to C16), all fixed with a failing test first. An older change archived in its worktree but still active in main now gets "close it" instead of "archive it" (user decision). Also fixed: `/kit:next` ran git once per archived change, 13.7 s and 116 programs before, 2.0 to 2.6 s and 24 programs after, with the same order for all 59 archived changes.
- Round 3 (2026-12-27): the review of round 2 gave 5 findings (C17 to C21), all fixed with a failing test first. Close with no name takes what next offers, a change archived twice is listed once, quoted text next to a merge is no archive, and the PRD of a change that waits in its worktree comes up after it's closed.
- Round 4 (2026-12-27): a quick review of round 3 gave 3 findings (C22 to C24), all fixed with a failing test first. The hook no longer reads quoted text: a merge back is recognised because another worktree already had the archive before the command.
