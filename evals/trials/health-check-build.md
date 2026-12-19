# Trial: /kit:health as built (change project-health-check, tasks 5.1 and 5.2)

Date: 2026-12-19. Kit 2.4.0 (unreleased), OpenSpec 2.4.1, Windows 11. Measured part run with `--no-run` (no tests, smoke or audit). AI review run as two plain agents given the `health-reviewer` instructions, because the installed kit didn't have the new agent yet.

## This repository

**Measured part at v2.2.0 (a copy in `../temp`), against the by-hand page of 2026-12-18:**
- Hotspots: the same 5 files with the same commit counts (knowledge.mjs 8, start-plan.mjs 9, verify.mjs 7, next.mjs 10, docs.mjs 8). Line counts within 1.
- Rewritten requirements: 4, not the page's 14. The page counted the change that first added a requirement as one of its changes (ADDED and MODIFIED: 14, top one 7). The script counts only MODIFIED, as the spec and design D5 say (4, top one 6). Kept the spec's rule: a requirement being added is not a decision changing.
- Came back: 0 of 46 changes. The highest share of rewritten lines was 4%, so nothing came near 25%.
- Verify reports light: fails on one change archived in the last 90 days without a passing report. Changes archived before the first verify report are named, not counted.
- Time: about 17 s at v2.2.0 and 18 s at HEAD. The first version took 66 s, almost all in "came back" (each git call costs about 0.1 s on Windows). Fixed by skipping blame on files nothing touched after the archive, and running 8 changes at a time.

**AI review, 2 runs on the same 12 files (5 hotspots and 7 hook and gate files), estimate 130k to 260k tokens:**

| Run | Findings | Tokens | Minutes | Known bug 1 (verify state rebuilt field by field) | Known bug 2 (missing openspec read as "not set up") |
|---|---|---|---|---|---|
| 1 | 15 | 161k | 2.0 | no | partly: the same wrong "No OpenSpec here yet" message, from a different cause (a banner line with `{`) |
| 2 | 15 | 154k | 1.7 | no | yes |

- The PRD's bar was "1 of 2 known bugs in 2 of 2 runs". Met in run 2. Run 1 found the same wrong message from a different cause. Neither run found bug 1.
- Both runs agreed on 5 bugs the by-hand check missed. All 5 were checked in the code at HEAD and hold:
  - `/kit:start` re-sync rebuilds `.claude/kit.json` from fixed keys and drops `reports`, `close` and `health` on a yes (start-plan.mjs:316).
  - `git mv` of a change into the archive gets past the archive gate (`git` is treated as a printing command, archive-gate.mjs:66).
  - Verify on main has no base, so committed files get no "without a test" advice (verify.mjs:90, while docsScan has the fallback).
  - docs.mjs ignores `knowledge_dir` (hard-coded `knowledge/`).
  - Moving a PRD whose parts folder holds only invalid parts leaves the folder behind (knowledge.mjs:415).
- Run 1 also found the BOM bug fixed in 2.3.1 (it read v2.2.0). The "fine" verdict was used once in each run, both times for the private-words hook.
- The estimate held: both runs fell inside 130k to 260k.

## Acme copy (a web app, about 136k lines of code)

- Time: 62 s for the measured part, inside the 60 s limit for "came back" (it wasn't stopped early).
- Came back: 5 of 89 changes, against 87 of 88 for the "same files" rule tried in the PRD. The 5 had 30% to 100% of their lines rewritten within 30 days, all in UI files with many commits that month. Likely real, not each proven by hand. The 25% and 10-line thresholds stay.
- Rewritten requirements: 15, the top one 9 times, the same as the explore's count.
- Top hotspot: the same file as the explore's count (46 commits, 2,380 lines).
- Review plan: 3 agents (two large source folders and the rest), estimated 340k to 680k tokens. tech-debt-skill used about 122k plus 4 subagents on the same copy, whose tokens it didn't report. The estimate was not checked with a real run here, so it is **unverified** for a large app.
- Growth: measured from the first commit (under 90 days, no tags), so "then" is 0 lines. Correct, though not useful until the project has a tag.

Details about Acme are in `private/`.
