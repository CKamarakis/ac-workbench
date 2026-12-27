# Verify: offer-close-after-archive

result: fail
date: 2026-12-27
commit: 4387f83
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran |  |
| code | ran |  |
| spec | ran |  |

## Safeguards

reach high, undo low, safety high; chosen: scenario-check, worktree, spec-review, probes, security-weighted, user-ok, group-review

your OK before merge: not yet

## Scenarios

33 scenario(s): 33 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| change-close: Archived and uncommitted | tests/kit/close.test.mjs |
| change-close: Worktree not merged back | tests/kit/close.test.mjs |
| change-close: Only the push is left | tests/kit/close.test.mjs |
| change-close: Waiting on a pull request | tests/kit/close.test.mjs |
| change-close: Unrelated edits | tests/kit/close.test.mjs |
| change-close: Older archived change | tests/kit/close.test.mjs |
| project-status: Forgotten close | tests/kit/status.test.mjs |
| project-status: Everything closed | tests/kit/status.test.mjs |
| quality-gates: Project with a docs page | tests/kit/hooks.test.mjs |
| quality-gates: Project without docs | tests/kit/hooks.test.mjs |
| quality-gates: Close action configured | tests/kit/hooks.test.mjs |
| quality-gates: First step of the archive skill | tests/kit/hooks.test.mjs |
| quality-gates: Archive failed | tests/kit/hooks.test.mjs |
| quality-gates: Move written with variables | tests/kit/hooks.test.mjs |
| quality-gates: Archive worked, a later part of the command failed | tests/kit/hooks.test.mjs |
| quality-gates: Merge back brings the archive in | tests/kit/hooks.test.mjs |
| quality-gates: Reading the archive | tests/kit/hooks.test.mjs |
| skill-routing: Worktree left after archive | tests/kit/next.test.mjs |
| skill-routing: Reminder shown once | tests/kit/next.test.mjs |
| skill-routing: Worktree of an active change | tests/kit/next.test.mjs |
| skill-routing: Covered by the close step | tests/kit/next.test.mjs |
| skill-routing: Nothing under way, roadmap present | tests/kit/next.test.mjs |
| skill-routing: Close comes before the roadmap | tests/kit/next.test.mjs |
| skill-routing: Close comes before the PRD question | tests/kit/next.test.mjs |
| skill-routing: Another change is under way | tests/kit/next.test.mjs |
| skill-routing: Another track's change | tests/kit/next.test.mjs |
| skill-routing: Already closed | tests/kit/next.test.mjs |
| skill-routing: No after the archive | tests/kit/next.test.mjs |
| skill-routing: Never answered | tests/kit/next.test.mjs |
| skill-routing: Archived by hand | tests/kit/next.test.mjs |
| skill-routing: Next change archived | tests/kit/close.test.mjs |
| skill-routing: Yes after the archive | tests/kit/lanes.test.mjs |
| skill-routing: Archive and close asked together | tests/kit/lanes.test.mjs |

## Docs sync

Not run yet.

## HARD (blocks archive)

| Id | Item | Detail |
|---|---|---|
| S1 | security review (medium) | plugins/kit/scripts/close.mjs unclosed() and plugins/kit/hooks/after-archive.mjs justArchived(): an archived folder name with shell characters (from a cloned repo) reaches the not-now command the agent runs, unquoted. next.mjs already refuses such names for worktrees |

## ADVISORY (your call)

| Id | Item | Detail |
|---|---|---|
| K:ok | your OK before merge (high-risk change): not given yet |  |
| V1 | review against the spec | change-close: Waiting on a pull request \| plugins/kit/scripts/close.mjs \| the spec says a pushed, unmerged branch keeps the change unclosed; the code finds it only while its worktree exists. With only the branch left, nothing is reported |
| V2 | review against the spec | change-close: Archived but not closed \| plugins/kit/scripts/close.mjs \| design D4 counts a worktree that holds the archive while main lacks it; from main the code misses one with another name when main never had the change |
| V3 | review against the spec | change-close: Older archived change \| plugins/kit/scripts/close.mjs \| spec unclear on which checkout "archived last" means; a session in another worktree does not see archives made elsewhere, and design does not say so |
| X1 | edge-case probe | Archive and close add-x, then plan a new change also called add-x, run next and status \| nothing about closing. A false "commit" or "worktree" left is expected from the code |
| X2 | edge-case probe | git merge wt/add-x -m "Merge openspec archive of add-x" in main \| no close message. The words in the message probably switch off the git skip |
| X3 | edge-case probe | add-a and add-b both archived in their own worktrees, main still lists both as active, run next from main \| close is the step. The other one probably counts as under way |
| X4 | edge-case probe | add-x archived in its worktree, linked to a PRD edited later, say no, run next from main \| the real next step. next may ask to review the plan of add-x instead |
| X5 | edge-case probe | not-now --change add-x twice, from the worktree and from main, then archive add-y \| one entry, add-x stays quiet, add-y is asked about |
| C1 | code review (medium) | close.mjs:288 \| from main, next offers to close changes that close itself cannot find: archived only in a worktree, or in a worktree with another name. facts() and pickChange() look in fewer places than unclosed() |
| C2 | code review (medium) | close.mjs:298 \| in a fresh worktree made from origin/main while the local main is behind, an old finished change looks unclosed, and close could offer to merge and remove the fresh worktree |
| C3 | code review (medium) | close.mjs:300 \| a leftover wt/<change> branch without a worktree counts as "merge left", but close has no merge step for it, so next offers the same close again and again |
| C4 | code review (medium) | skills/close/SKILL.md:67 \| a no inside close (to merging or removing the worktree) is not recorded with not-now, so next asks to close again |
| C5 | code review (medium) | next.mjs:192 \| the "after" line holds only the reason: the command, the choices and the PRD path are dropped, so after a no the next step can be incomplete |
| C6 | code review (medium) | next.mjs:192, close.mjs:251, after-archive.mjs:64 \| when a change name was used before, the offered /kit:close <name> stops with "more than one archived change". The dated folder name is needed |
| C7 | code review (medium) | close.mjs:273 and 320 \| a project opened through a symlink, junction or Windows short path: the subfolder is computed wrongly and a change in a worktree is missed |
| C8 | code review (medium) | status.mjs:363 \| from main, status says a change archived in its worktree is not closed and also lists it as active work to verify and archive |

## Overrides

None.

<!-- kit-verify-data {"change":"offer-close-after-archive","date":"2026-12-27","commit":"4387f83","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":731}],"items":[{"id":"K:ok","level":"ADVISORY","what":"your OK before merge (high-risk change): not given yet","source":"ok"},{"id":"S1","level":"HARD","what":"security review (medium)","detail":"plugins/kit/scripts/close.mjs unclosed() and plugins/kit/hooks/after-archive.mjs justArchived(): an archived folder name with shell characters (from a cloned repo) reaches the not-now command the agent runs, unquoted. next.mjs already refuses such names for worktrees","source":"security","severity":"medium"},{"id":"V1","level":"ADVISORY","what":"review against the spec","detail":"change-close: Waiting on a pull request | plugins/kit/scripts/close.mjs | the spec says a pushed, unmerged branch keeps the change unclosed; the code finds it only while its worktree exists. With only the branch left, nothing is reported","source":"spec"},{"id":"V2","level":"ADVISORY","what":"review against the spec","detail":"change-close: Archived but not closed | plugins/kit/scripts/close.mjs | design D4 counts a worktree that holds the archive while main lacks it; from main the code misses one with another name when main never had the change","source":"spec"},{"id":"V3","level":"ADVISORY","what":"review against the spec","detail":"change-close: Older archived change | plugins/kit/scripts/close.mjs | spec unclear on which checkout \"archived last\" means; a session in another worktree does not see archives made elsewhere, and design does not say so","source":"spec"},{"id":"X1","level":"ADVISORY","what":"edge-case probe","detail":"Archive and close add-x, then plan a new change also called add-x, run next and status | nothing about closing. A false \"commit\" or \"worktree\" left is expected from the code","source":"probe"},{"id":"X2","level":"ADVISORY","what":"edge-case probe","detail":"git merge wt/add-x -m \"Merge openspec archive of add-x\" in main | no close message. The words in the message probably switch off the git skip","source":"probe"},{"id":"X3","level":"ADVISORY","what":"edge-case probe","detail":"add-a and add-b both archived in their own worktrees, main still lists both as active, run next from main | close is the step. The other one probably counts as under way","source":"probe"},{"id":"X4","level":"ADVISORY","what":"edge-case probe","detail":"add-x archived in its worktree, linked to a PRD edited later, say no, run next from main | the real next step. next may ask to review the plan of add-x instead","source":"probe"},{"id":"X5","level":"ADVISORY","what":"edge-case probe","detail":"not-now --change add-x twice, from the worktree and from main, then archive add-y | one entry, add-x stays quiet, add-y is asked about","source":"probe"},{"id":"C1","level":"ADVISORY","what":"code review (medium)","detail":"close.mjs:288 | from main, next offers to close changes that close itself cannot find: archived only in a worktree, or in a worktree with another name. facts() and pickChange() look in fewer places than unclosed()","source":"code","severity":"medium"},{"id":"C2","level":"ADVISORY","what":"code review (medium)","detail":"close.mjs:298 | in a fresh worktree made from origin/main while the local main is behind, an old finished change looks unclosed, and close could offer to merge and remove the fresh worktree","source":"code","severity":"medium"},{"id":"C3","level":"ADVISORY","what":"code review (medium)","detail":"close.mjs:300 | a leftover wt/<change> branch without a worktree counts as \"merge left\", but close has no merge step for it, so next offers the same close again and again","source":"code","severity":"medium"},{"id":"C4","level":"ADVISORY","what":"code review (medium)","detail":"skills/close/SKILL.md:67 | a no inside close (to merging or removing the worktree) is not recorded with not-now, so next asks to close again","source":"code","severity":"medium"},{"id":"C5","level":"ADVISORY","what":"code review (medium)","detail":"next.mjs:192 | the \"after\" line holds only the reason: the command, the choices and the PRD path are dropped, so after a no the next step can be incomplete","source":"code","severity":"medium"},{"id":"C6","level":"ADVISORY","what":"code review (medium)","detail":"next.mjs:192, close.mjs:251, after-archive.mjs:64 | when a change name was used before, the offered /kit:close <name> stops with \"more than one archived change\". The dated folder name is needed","source":"code","severity":"medium"},{"id":"C7","level":"ADVISORY","what":"code review (medium)","detail":"close.mjs:273 and 320 | a project opened through a symlink, junction or Windows short path: the subfolder is computed wrongly and a change in a worktree is missed","source":"code","severity":"medium"},{"id":"C8","level":"ADVISORY","what":"code review (medium)","detail":"status.mjs:363 | from main, status says a change archived in its worktree is not closed and also lists it as active work to verify and archive","source":"code","severity":"medium"}],"overrides":[],"reviews":{"security":{"how":"ran","note":"","date":"2026-12-27"},"spec":{"how":"ran","note":"","date":"2026-12-27"},"code":{"how":"ran","note":"","date":"2026-12-27"}},"securityNeed":{"needed":true,"why":"safety rated high. risky code: child_process in evals/next/cases.yaml, spawnSync( in tools/smoke.mjs"},"result":"fail","scenarios":{"quality-gates: Merge back brings the archive in":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-27"},"skill-routing: Worktree left after archive":{"test":"tests/kit/next.test.mjs","date":"2026-12-27"},"skill-routing: Reminder shown once":{"test":"tests/kit/next.test.mjs","date":"2026-12-27"},"skill-routing: Worktree of an active change":{"test":"tests/kit/next.test.mjs","date":"2026-12-27"},"skill-routing: Nothing under way, roadmap present":{"test":"tests/kit/next.test.mjs","date":"2026-12-27"}},"scenarioCheck":[{"capability":"change-close","scenario":"Archived and uncommitted","name":"change-close: Archived and uncommitted","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Worktree not merged back","name":"change-close: Worktree not merged back","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Only the push is left","name":"change-close: Only the push is left","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Waiting on a pull request","name":"change-close: Waiting on a pull request","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Unrelated edits","name":"change-close: Unrelated edits","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Older archived change","name":"change-close: Older archived change","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"project-status","scenario":"Forgotten close","name":"project-status: Forgotten close","status":"named","test":"tests/kit/status.test.mjs"},{"capability":"project-status","scenario":"Everything closed","name":"project-status: Everything closed","status":"named","test":"tests/kit/status.test.mjs"},{"capability":"quality-gates","scenario":"Project with a docs page","name":"quality-gates: Project with a docs page","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Project without docs","name":"quality-gates: Project without docs","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Close action configured","name":"quality-gates: Close action configured","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"First step of the archive skill","name":"quality-gates: First step of the archive skill","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive failed","name":"quality-gates: Archive failed","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Move written with variables","name":"quality-gates: Move written with variables","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive worked, a later part of the command failed","name":"quality-gates: Archive worked, a later part of the command failed","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Merge back brings the archive in","name":"quality-gates: Merge back brings the archive in","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Reading the archive","name":"quality-gates: Reading the archive","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"skill-routing","scenario":"Worktree left after archive","name":"skill-routing: Worktree left after archive","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Reminder shown once","name":"skill-routing: Reminder shown once","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Worktree of an active change","name":"skill-routing: Worktree of an active change","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Covered by the close step","name":"skill-routing: Covered by the close step","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Nothing under way, roadmap present","name":"skill-routing: Nothing under way, roadmap present","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Close comes before the roadmap","name":"skill-routing: Close comes before the roadmap","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Close comes before the PRD question","name":"skill-routing: Close comes before the PRD question","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Another change is under way","name":"skill-routing: Another change is under way","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Another track's change","name":"skill-routing: Another track's change","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Already closed","name":"skill-routing: Already closed","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"No after the archive","name":"skill-routing: No after the archive","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Never answered","name":"skill-routing: Never answered","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Archived by hand","name":"skill-routing: Archived by hand","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"skill-routing","scenario":"Next change archived","name":"skill-routing: Next change archived","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"skill-routing","scenario":"Yes after the archive","name":"skill-routing: Yes after the archive","status":"named","test":"tests/kit/lanes.test.mjs"},{"capability":"skill-routing","scenario":"Archive and close asked together","name":"skill-routing: Archive and close asked together","status":"named","test":"tests/kit/lanes.test.mjs"}],"code":"deb70c51757a037fb58d43b093844f8c067be795","webUi":false,"safeguards":{"date":"2026-12-27","ratings":{"reach":{"level":"high","why":"changes what a hook does in every kit project, next's output and four specs"},"undo":{"level":"low","why":"reverting the commits undoes it, and the remembered no is a small local file"},"safety":{"level":"high","why":"edits archive-gate.mjs, the hook that blocks unverified archives"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"groupWhy":"reach rated high; safety rated high"}} -->
