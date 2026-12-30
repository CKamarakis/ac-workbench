# Verify: close-one-question

result: pass
date: 2026-12-30
commit: 32cb659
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

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

ui review: not chosen, so the design check didn't run either

## Scenarios

16 scenario(s): 15 with a test, 1 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| change-close: User says no | by hand: read the close skill's No branch and the summary code: no step runs, and the commands to merge, push and remove are printed |
| change-close: PRD and milestone finished | tests/kit/close.test.mjs |
| change-close: One left out | tests/kit/close.test.mjs |
| change-close: Not finished yet | tests/kit/close.test.mjs |
| change-close: No PRD and no roadmap | tests/kit/close.test.mjs |
| change-close: OK covers everything | tests/kit/close.test.mjs |
| change-close: Code changed since the OK | tests/kit/close.test.mjs |
| change-close: Push the OK did not name | tests/kit/close.test.mjs |
| change-close: Approved code not committed | tests/kit/close.test.mjs |
| change-close: New code on the branch after a first merge | tests/kit/close.test.mjs |
| change-close: OK taken back | tests/kit/close.test.mjs |
| change-close: Two milestones with one ID | tests/kit/close.test.mjs |
| change-close: Close stopped after marking | tests/kit/close.test.mjs |
| quality-gates: OK recorded | tests/kit/close.test.mjs |
| quality-gates: OK names what follows | tests/kit/close.test.mjs |
| quality-gates: Question changed since it was shown | tests/kit/close.test.mjs |

## Docs sync

docs last updated: 2026-12-30 (b4d858c); code commits since: 0; no apply receipt  (date: 2026-12-30)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 5 | 5 | 0 | 0 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

None.

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| S1 | security review (medium) - close.mjs agreement(): the saved OK is checked against the folder close runs from, so new code on the branch can be merged and pushed after a first close | fixed in b4d858c | 2026-12-30 |
| S2 | security review (low) - close.mjs: PRD titles and paths with shell characters are printed for commands the agent writes | fixed in b4d858c | 2026-12-30 |
| S3 | security review (low) - second review: PRD titles can still break out of a quoted commit message | fixed in b4d858c | 2026-12-30 |
| C1 | code review (medium) - close.mjs agreement(): approved code that isn't committed passes the check, so main can be pushed without it | fixed in b4d858c | 2026-12-30 |
| C2 | code review (medium) - An OK the user takes back before the archive still counts at close | fixed in b4d858c | 2026-12-30 |
| C3 | code review (medium) - close.mjs finishes(): misses other changes that exist only in another worktree, so a PRD or milestone is offered too early | fixed in b4d858c | 2026-12-30 |
| C4 | code review (medium) - close.mjs mark(): a PRD marked but not committed isn't picked up by the next close | fixed in b4d858c | 2026-12-30 |
| C5 | code review (medium) - close.mjs mark(): with two milestones of one ID, the wrong one can be marked done | fixed in b4d858c | 2026-12-30 |
| C6 | code review (medium) - close.mjs summary: a PRD left out in the OK isn't named as still Building | fixed in b4d858c | 2026-12-30 |
| C7 | code review (medium) - close.mjs steps(): a push with nothing to push stays listed when the PRD was left out | fixed in b4d858c | 2026-12-30 |
| C8 | code review (medium) - close.mjs: a PRD left out in close's own question is asked about again on every later close | fixed in b4d858c | 2026-12-30 |
| C9 | code review (medium) - second review: a linked node_modules counts as code on Mac and Linux, so the OK never counts there | fixed in b4d858c | 2026-12-30 |
| C10 | code review (medium) - second review: code changed between the question and the yes is covered by the OK | fixed in b4d858c | 2026-12-30 |
| C11 | code review (medium) - second review: the close skill doesn't say how to take an OK back | fixed in b4d858c | 2026-12-30 |
| C12 | code review (low) - second review: an OK can't be recorded when the report is staged and then changed again | fixed in b4d858c | 2026-12-30 |
| C13 | code review (low) - second review: take-back reports success when there was no OK, and the report keeps showing it | fixed in b4d858c | 2026-12-30 |
| C14 | code review (low) - second review: a left-out PRD is asked about again when the OK stops counting before close is done | fixed in b4d858c | 2026-12-30 |

<!-- kit-verify-data {"change":"close-one-question","date":"2026-12-30","commit":"32cb659","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":607}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"","date":"2026-12-30"},"code":{"how":"ran","note":"","date":"2026-12-30"}},"securityNeed":{"needed":true,"why":"plugins/kit/scripts/sessions.mjs. risky code: child_process in evals/close/cases.yaml, child_process in evals/verify/cases.yaml, spawnSync( in evals/verify/cases.yaml, child_process in plugins/kit/scripts/agreement.mjs, spawnSync( in plugins/kit/scripts/agreement.mjs and 2 more"},"result":"pass","scenarios":{"change-close: User says no":{"byHand":true,"note":"read the close skill's No branch and the summary code: no step runs, and the commands to merge, push and remove are printed","date":"2026-12-30"}},"scenarioCheck":[{"capability":"change-close","scenario":"User says no","name":"change-close: User says no","status":"by-hand","test":null,"note":"read the close skill's No branch and the summary code: no step runs, and the commands to merge, push and remove are printed"},{"capability":"change-close","scenario":"PRD and milestone finished","name":"change-close: PRD and milestone finished","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"One left out","name":"change-close: One left out","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Not finished yet","name":"change-close: Not finished yet","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"No PRD and no roadmap","name":"change-close: No PRD and no roadmap","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"OK covers everything","name":"change-close: OK covers everything","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Code changed since the OK","name":"change-close: Code changed since the OK","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Push the OK did not name","name":"change-close: Push the OK did not name","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Approved code not committed","name":"change-close: Approved code not committed","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"New code on the branch after a first merge","name":"change-close: New code on the branch after a first merge","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"OK taken back","name":"change-close: OK taken back","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Two milestones with one ID","name":"change-close: Two milestones with one ID","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Close stopped after marking","name":"change-close: Close stopped after marking","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"quality-gates","scenario":"OK recorded","name":"quality-gates: OK recorded","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"quality-gates","scenario":"OK names what follows","name":"quality-gates: OK names what follows","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"quality-gates","scenario":"Question changed since it was shown","name":"quality-gates: Question changed since it was shown","status":"named","test":"tests/kit/close.test.mjs"}],"code":"513f54517bba81398b1d3f080b90329fd6d7450f","webUi":true,"resolved":[{"item":"S1","what":"security review (medium)","detail":"close.mjs agreement(): the saved OK is checked against the folder close runs from, so new code on the branch can be merged and pushed after a first close","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"S2","what":"security review (low)","detail":"close.mjs: PRD titles and paths with shell characters are printed for commands the agent writes","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"S3","what":"security review (low)","detail":"second review: PRD titles can still break out of a quoted commit message","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C1","what":"code review (medium)","detail":"close.mjs agreement(): approved code that isn't committed passes the check, so main can be pushed without it","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C2","what":"code review (medium)","detail":"An OK the user takes back before the archive still counts at close","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C3","what":"code review (medium)","detail":"close.mjs finishes(): misses other changes that exist only in another worktree, so a PRD or milestone is offered too early","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C4","what":"code review (medium)","detail":"close.mjs mark(): a PRD marked but not committed isn't picked up by the next close","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C5","what":"code review (medium)","detail":"close.mjs mark(): with two milestones of one ID, the wrong one can be marked done","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C6","what":"code review (medium)","detail":"close.mjs summary: a PRD left out in the OK isn't named as still Building","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C7","what":"code review (medium)","detail":"close.mjs steps(): a push with nothing to push stays listed when the PRD was left out","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C8","what":"code review (medium)","detail":"close.mjs: a PRD left out in close's own question is asked about again on every later close","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C9","what":"code review (medium)","detail":"second review: a linked node_modules counts as code on Mac and Linux, so the OK never counts there","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C10","what":"code review (medium)","detail":"second review: code changed between the question and the yes is covered by the OK","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C11","what":"code review (medium)","detail":"second review: the close skill doesn't say how to take an OK back","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C12","what":"code review (low)","detail":"second review: an OK can't be recorded when the report is staged and then changed again","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C13","what":"code review (low)","detail":"second review: take-back reports success when there was no OK, and the report keeps showing it","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C14","what":"code review (low)","detail":"second review: a left-out PRD is asked about again when the OK stops counting before close is done","note":"fixed in b4d858c","date":"2026-12-30"}],"docsSync":{"date":"2026-12-30","docsUpdated":{"commit":"b4d858c","date":"2026-12-30"},"codeCommitsSince":0,"receipt":false,"proposed":5,"written":5,"declined":0,"leftOut":0,"unplanned":[]}} -->
