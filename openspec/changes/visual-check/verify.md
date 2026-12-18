# Verify: visual-check

result: pass
date: 2026-12-18
commit: 3531345
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran | security review by a subagent on the diff: no findings |
| code | ran | code review by a subagent on the diff |
| spec | ran |  |
| ui | substitute | Impeccable context loaded; critique and audit done by hand from the trial screenshots and the code, since the page is small, static and local |

## Safeguards

reach medium, undo low, safety high; chosen: scenario-check, worktree, spec-review, probes, security-weighted, user-ok, ui-review

your OK before merge: not yet

## Scenarios

24 scenario(s): 17 with a test, 4 checked by hand, 3 without a test

| Scenario | Checked by |
|---|---|
| visual-check: Change with a screen | tests/kit/visual.test.mjs |
| visual-check: Change without a screen | tests/kit/visual.test.mjs |
| visual-check: Unclear whether it touches a screen | tests/kit/visual.test.mjs |
| visual-check: Not a web-ui project | tests/kit/visual.test.mjs |
| visual-check: Check after the build | by hand: Acme trial 2026-12-18: yes at apply start, desktop and phone pictures taken after the last task and before /kit:verify (session log) |
| visual-check: Asked for directly | no test |
| visual-check: Screen behind a login | by hand: Acme trial: logged in with the test account, password found 0 times in all three session logs |
| visual-check: App can't run | no test |
| visual-check: Overlap fixed | by hand: Acme trial: 4 layout mistakes fixed and retaken, before pictures kept as -before, listed under fixes |
| visual-check: Still wrong after two retakes | tests/kit/visual.test.mjs |
| visual-check: Matter of taste | by hand: Acme trial: one taste question asked (open tab fill), changed only after the user's answer |
| visual-check: Spec mismatch | no test |
| visual-check: Page after the check | tests/kit/visual.test.mjs |
| visual-check: Working pictures never committed | tests/kit/templates.test.mjs |
| visual-check: Project not re-synced yet | tests/kit/close.test.mjs |
| visual-check: Picture opened full size | tests/kit/visual.test.mjs |
| visual-check: Two pictures kept | tests/kit/close.test.mjs |
| visual-check: Keep choice made at the check | tests/kit/visual.test.mjs |
| visual-check: Claude recommends which to keep | tests/kit/visual.test.mjs |
| visual-check: Public repository | tests/kit/visual.test.mjs |
| visual-check: Pictures swapped | tests/kit/visual.test.mjs |
| visual-check: Pictures can't be read | tests/kit/close.test.mjs |
| visual-check: None kept | tests/kit/close.test.mjs |
| visual-check: No pictures | tests/kit/close.test.mjs |

## Docs sync

docs last updated: 2026-12-18 (ad3fc53); code commits since: 3; no apply receipt  (date: 2026-12-18)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 7 | 7 | 0 | 3 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

| Id | Item | Detail |
|---|---|---|
| N:visual-check: Asked for directly | scenario without a test | visual-check: Asked for directly |
| N:visual-check: App can't run | scenario without a test | visual-check: App can't run |
| N:visual-check: Spec mismatch | scenario without a test | visual-check: Spec mismatch |
| K:ok | your OK before merge (high-risk change): not given yet |  |

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| C1 | code review (high) - close commits every working picture when .gitignore lacks the visual/ line (close.mjs uncommitted) | fixed in cd27123 | 2026-12-18 |
| C2 | code review (medium) - a second keep leaves earlier pictures in pictures/ (visual.mjs keep) | fixed in cd27123 | 2026-12-18 |
| C3 | code review (medium) - login command keeps a CRLF or quotes from .env.local and doesn't run in PowerShell (visual-check SKILL.md) | fixed in cd27123 | 2026-12-18 |
| C4 | code review (low) - public warning unclear in claude keep mode (close SKILL.md) | fixed in cd27123 | 2026-12-18 |
| C5 | code review (low) - semicolon in close SKILL.md pictures step | fixed in cd27123 | 2026-12-18 |
| C6 | code review (low) - recommend and keep-mode missing from skill, CHANGELOG and usage line | fixed in cd27123 | 2026-12-18 |
| C7 | code review (low) - start "" fails in PowerShell (both skills) | fixed in cd27123 | 2026-12-18 |
| C8 | code review (low) - offer misreads backslash paths and drops real component files like Header.js (visual.mjs) | fixed in cd27123 | 2026-12-18 |
| V1 | review against the spec - visual-check: Working pictures never committed \| close.mjs uncommitted(), close SKILL step 6 \| spec says never committed; a project not yet re-synced lacks the .gitignore line, so close would commit visual/ (pictures, index.html, manifest.json) | fixed in cd27123 | 2026-12-18 |
| V4 | review against the spec - visual-check: No pictures \| visual.mjs closeFacts \| a broken manifest.json gives final 0, so close says pictures: none and skips silently; the error isn't shown | fixed in cd27123 | 2026-12-18 |
| I1 | UI review (Impeccable) (medium) - results page: pictures can't be opened full size to check details; wrap each picture in a link to its file \| visual.mjs renderPage | fixed in cd27123 | 2026-12-18 |
| X1 | edge-case probe - project whose kit .gitignore block lacks openspec/changes/**/visual/: check, archive, close \| no visual/ path in uncommitted.own or the commit | fixed in cd27123 | 2026-12-18 |
| X2 | edge-case probe - archived change with pictures and an invalid manifest.json \| close says the pictures can't be read, not pictures: none | fixed in cd27123 | 2026-12-18 |
| X5 | edge-case probe - visual.mjs keep --pick "" from PowerShell 5, and --pick a.jpg,a.jpg \| kept none and no pictures/ folder, one copy for a duplicate, kept.json written | checked: an empty or missing --pick keeps none and removes the folder (test), duplicates are merged before copying | 2026-12-18 |
| V2 | review against the spec - visual-check: Pictures kept at close \| close SKILL.md 'Pick my own' \| spec lets the user pick 1 to 3 pictures; one option per screen means one picture of a screen with desktop and phone can't be picked alone | fixed in 3531345 | 2026-12-18 |
| V3 | review against the spec - visual-check: Visual check offered at the start of apply \| visual.mjs offer \| spec says a change touches a screen when the plan names pages; offer reads file names only (D3), so a page named only in words with a .sql file gets no question | fixed in 3531345 | 2026-12-18 |
| X3 | edge-case probe - login step from PowerShell, and whether playwright-cli fill echoes the filled value \| password never in a shown command, output or message | fixed in 3531345 | 2026-12-18 |
| X4 | edge-case probe - check how it looks with no active change, or several \| a clear one-line answer on which change gets visual/, no raw error or pictures in an archived change | fixed in 3531345 | 2026-12-18 |
| I2 | UI review (Impeccable) (low) - results page: after close it doesn't say which pictures were kept \| visual.mjs renderPage | fixed in 3531345 | 2026-12-18 |
| I3 | UI review (Impeccable) (low) - results page: images have no width and height, so the page shifts while they load \| visual.mjs renderPage | fixed in 3531345 | 2026-12-18 |

<!-- kit-verify-data {"change":"visual-check","date":"2026-12-18","commit":"3531345","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[{"id":"N:visual-check: Asked for directly","level":"ADVISORY","what":"scenario without a test","detail":"visual-check: Asked for directly","source":"scenarios"},{"id":"N:visual-check: App can't run","level":"ADVISORY","what":"scenario without a test","detail":"visual-check: App can't run","source":"scenarios"},{"id":"N:visual-check: Spec mismatch","level":"ADVISORY","what":"scenario without a test","detail":"visual-check: Spec mismatch","source":"scenarios"},{"id":"K:ok","level":"ADVISORY","what":"your OK before merge (high-risk change): not given yet","source":"ok"}],"overrides":[],"reviews":{"security":{"how":"ran","note":"security review by a subagent on the diff: no findings","date":"2026-12-18"},"spec":{"how":"ran","note":"","date":"2026-12-18"},"ui":{"how":"substitute","note":"Impeccable context loaded; critique and audit done by hand from the trial screenshots and the code, since the page is small, static and local","date":"2026-12-18"},"code":{"how":"ran","note":"code review by a subagent on the diff","date":"2026-12-18"}},"scenarioCheck":[{"capability":"visual-check","scenario":"Change with a screen","name":"visual-check: Change with a screen","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Change without a screen","name":"visual-check: Change without a screen","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Unclear whether it touches a screen","name":"visual-check: Unclear whether it touches a screen","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Not a web-ui project","name":"visual-check: Not a web-ui project","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Check after the build","name":"visual-check: Check after the build","status":"by-hand","test":null,"note":"Acme trial 2026-12-18: yes at apply start, desktop and phone pictures taken after the last task and before /kit:verify (session log)"},{"capability":"visual-check","scenario":"Asked for directly","name":"visual-check: Asked for directly","status":"missing","test":null},{"capability":"visual-check","scenario":"Screen behind a login","name":"visual-check: Screen behind a login","status":"by-hand","test":null,"note":"Acme trial: logged in with the test account, password found 0 times in all three session logs"},{"capability":"visual-check","scenario":"App can't run","name":"visual-check: App can't run","status":"missing","test":null},{"capability":"visual-check","scenario":"Overlap fixed","name":"visual-check: Overlap fixed","status":"by-hand","test":null,"note":"Acme trial: 4 layout mistakes fixed and retaken, before pictures kept as -before, listed under fixes"},{"capability":"visual-check","scenario":"Still wrong after two retakes","name":"visual-check: Still wrong after two retakes","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Matter of taste","name":"visual-check: Matter of taste","status":"by-hand","test":null,"note":"Acme trial: one taste question asked (open tab fill), changed only after the user's answer"},{"capability":"visual-check","scenario":"Spec mismatch","name":"visual-check: Spec mismatch","status":"missing","test":null},{"capability":"visual-check","scenario":"Page after the check","name":"visual-check: Page after the check","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Working pictures never committed","name":"visual-check: Working pictures never committed","status":"recorded","test":"tests/kit/templates.test.mjs","note":""},{"capability":"visual-check","scenario":"Project not re-synced yet","name":"visual-check: Project not re-synced yet","status":"recorded","test":"tests/kit/close.test.mjs","note":""},{"capability":"visual-check","scenario":"Picture opened full size","name":"visual-check: Picture opened full size","status":"recorded","test":"tests/kit/visual.test.mjs","note":""},{"capability":"visual-check","scenario":"Two pictures kept","name":"visual-check: Two pictures kept","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"visual-check","scenario":"Keep choice made at the check","name":"visual-check: Keep choice made at the check","status":"recorded","test":"tests/kit/visual.test.mjs","note":""},{"capability":"visual-check","scenario":"Claude recommends which to keep","name":"visual-check: Claude recommends which to keep","status":"recorded","test":"tests/kit/visual.test.mjs","note":""},{"capability":"visual-check","scenario":"Public repository","name":"visual-check: Public repository","status":"named","test":"tests/kit/visual.test.mjs"},{"capability":"visual-check","scenario":"Pictures swapped","name":"visual-check: Pictures swapped","status":"recorded","test":"tests/kit/visual.test.mjs","note":""},{"capability":"visual-check","scenario":"Pictures can't be read","name":"visual-check: Pictures can't be read","status":"recorded","test":"tests/kit/close.test.mjs","note":""},{"capability":"visual-check","scenario":"None kept","name":"visual-check: None kept","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"visual-check","scenario":"No pictures","name":"visual-check: No pictures","status":"named","test":"tests/kit/close.test.mjs"}],"webUi":false,"scenarios":{"visual-check: Working pictures never committed":{"test":"tests/kit/templates.test.mjs","date":"2026-12-18"},"visual-check: Keep choice made at the check":{"test":"tests/kit/visual.test.mjs","date":"2026-12-18"},"visual-check: Claude recommends which to keep":{"test":"tests/kit/visual.test.mjs","date":"2026-12-18"},"visual-check: Check after the build":{"byHand":true,"note":"Acme trial 2026-12-18: yes at apply start, desktop and phone pictures taken after the last task and before /kit:verify (session log)","date":"2026-12-18"},"visual-check: Screen behind a login":{"byHand":true,"note":"Acme trial: logged in with the test account, password found 0 times in all three session logs","date":"2026-12-18"},"visual-check: Overlap fixed":{"byHand":true,"note":"Acme trial: 4 layout mistakes fixed and retaken, before pictures kept as -before, listed under fixes","date":"2026-12-18"},"visual-check: Matter of taste":{"byHand":true,"note":"Acme trial: one taste question asked (open tab fill), changed only after the user's answer","date":"2026-12-18"},"visual-check: Project not re-synced yet":{"test":"tests/kit/close.test.mjs","date":"2026-12-18"},"visual-check: Picture opened full size":{"test":"tests/kit/visual.test.mjs","date":"2026-12-18"},"visual-check: Pictures swapped":{"test":"tests/kit/visual.test.mjs","date":"2026-12-18"},"visual-check: Pictures can't be read":{"test":"tests/kit/close.test.mjs","date":"2026-12-18"}},"safeguards":{"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"Several modules change: close.mjs facts, the lanes.mjs routing block, the gitignore template and a new skill. All are additions."},"undo":{"level":"low","why":"Reverting the commits undoes it. Other projects get the rule and the gitignore line only on re-sync."},"safety":{"level":"high","why":"The check logs in with the test account from .env.local, and kept pictures can show real data and go public once pushed."}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"uiWhy":"plugins/kit/scripts/visual.mjs (results page index.html)"},"docsSync":{"date":"2026-12-18","docsUpdated":{"commit":"ad3fc53","date":"2026-12-18"},"codeCommitsSince":3,"receipt":false,"proposed":7,"written":7,"declined":0,"leftOut":3,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (high)","detail":"close commits every working picture when .gitignore lacks the visual/ line (close.mjs uncommitted)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C2","what":"code review (medium)","detail":"a second keep leaves earlier pictures in pictures/ (visual.mjs keep)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C3","what":"code review (medium)","detail":"login command keeps a CRLF or quotes from .env.local and doesn't run in PowerShell (visual-check SKILL.md)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C4","what":"code review (low)","detail":"public warning unclear in claude keep mode (close SKILL.md)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C5","what":"code review (low)","detail":"semicolon in close SKILL.md pictures step","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C6","what":"code review (low)","detail":"recommend and keep-mode missing from skill, CHANGELOG and usage line","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C7","what":"code review (low)","detail":"start \"\" fails in PowerShell (both skills)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"C8","what":"code review (low)","detail":"offer misreads backslash paths and drops real component files like Header.js (visual.mjs)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"V1","what":"review against the spec","detail":"visual-check: Working pictures never committed | close.mjs uncommitted(), close SKILL step 6 | spec says never committed; a project not yet re-synced lacks the .gitignore line, so close would commit visual/ (pictures, index.html, manifest.json)","note":"fixed in cd27123","date":"2026-12-18"},{"item":"V4","what":"review against the spec","detail":"visual-check: No pictures | visual.mjs closeFacts | a broken manifest.json gives final 0, so close says pictures: none and skips silently; the error isn't shown","note":"fixed in cd27123","date":"2026-12-18"},{"item":"I1","what":"UI review (Impeccable) (medium)","detail":"results page: pictures can't be opened full size to check details; wrap each picture in a link to its file | visual.mjs renderPage","note":"fixed in cd27123","date":"2026-12-18"},{"item":"X1","what":"edge-case probe","detail":"project whose kit .gitignore block lacks openspec/changes/**/visual/: check, archive, close | no visual/ path in uncommitted.own or the commit","note":"fixed in cd27123","date":"2026-12-18"},{"item":"X2","what":"edge-case probe","detail":"archived change with pictures and an invalid manifest.json | close says the pictures can't be read, not pictures: none","note":"fixed in cd27123","date":"2026-12-18"},{"item":"X5","what":"edge-case probe","detail":"visual.mjs keep --pick \"\" from PowerShell 5, and --pick a.jpg,a.jpg | kept none and no pictures/ folder, one copy for a duplicate, kept.json written","note":"checked: an empty or missing --pick keeps none and removes the folder (test), duplicates are merged before copying","date":"2026-12-18"},{"item":"V2","what":"review against the spec","detail":"visual-check: Pictures kept at close | close SKILL.md 'Pick my own' | spec lets the user pick 1 to 3 pictures; one option per screen means one picture of a screen with desktop and phone can't be picked alone","note":"fixed in 3531345","date":"2026-12-18"},{"item":"V3","what":"review against the spec","detail":"visual-check: Visual check offered at the start of apply | visual.mjs offer | spec says a change touches a screen when the plan names pages; offer reads file names only (D3), so a page named only in words with a .sql file gets no question","note":"fixed in 3531345","date":"2026-12-18"},{"item":"X3","what":"edge-case probe","detail":"login step from PowerShell, and whether playwright-cli fill echoes the filled value | password never in a shown command, output or message","note":"fixed in 3531345","date":"2026-12-18"},{"item":"X4","what":"edge-case probe","detail":"check how it looks with no active change, or several | a clear one-line answer on which change gets visual/, no raw error or pictures in an archived change","note":"fixed in 3531345","date":"2026-12-18"},{"item":"I2","what":"UI review (Impeccable) (low)","detail":"results page: after close it doesn't say which pictures were kept | visual.mjs renderPage","note":"fixed in 3531345","date":"2026-12-18"},{"item":"I3","what":"UI review (Impeccable) (low)","detail":"results page: images have no width and height, so the page shifts while they load | visual.mjs renderPage","note":"fixed in 3531345","date":"2026-12-18"}],"result":"pass"} -->
