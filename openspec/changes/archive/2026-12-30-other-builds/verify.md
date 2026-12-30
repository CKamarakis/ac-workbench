# Verify: other-builds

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
| security | ran | whole branch reviewed: no high or medium issue in this change |
| code | ran |  |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

ui review: not chosen, so the design check didn't run either

## Scenarios

12 scenario(s): 12 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| change-close: One change was waiting | tests/kit/sessions.test.mjs |
| change-close: Not merged | tests/kit/close.test.mjs |
| change-close: Waits for two | tests/kit/sessions.test.mjs |
| project-status: Two builds in worktrees | tests/kit/sessions.test.mjs |
| project-status: One session | tests/kit/sessions.test.mjs |
| project-status: Stopped test run | tests/kit/sessions.test.mjs |
| quality-gates: Second verify | tests/kit/sessions.test.mjs |
| quality-gates: Waiting | tests/kit/sessions.test.mjs |
| quality-gates: Crashed run | tests/kit/sessions.test.mjs |
| skill-routing: Not merged yet | tests/kit/sessions.test.mjs |
| skill-routing: Merged now | tests/kit/sessions.test.mjs |
| skill-routing: Unknown name | tests/kit/sessions.test.mjs |

## Docs sync

docs last updated: 2026-12-30 (b4d858c); code commits since: 0; no apply receipt  (date: 2026-12-30)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 2 | 2 | 0 | 0 |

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
| C1 | code review (medium) - close.mjs summary: says a waiting change can go on while it still waits for another unmerged change | fixed in b4d858c | 2026-12-30 |
| C2 | code review (medium) - verify run --wait: the running report is written only after the wait, so reviews can't be recorded for up to an hour | fixed in b4d858c | 2026-12-30 |
| C3 | code review (medium) - sessions.mjs waitForOthers: two sessions that both wait can start together, in the gap between the waiting and the running note | fixed in b4d858c | 2026-12-30 |
| C4 | code review (low) - second review: two waiting runs that start at the same moment can still run together, and a live note can be removed | fixed in b4d858c | 2026-12-30 |

<!-- kit-verify-data {"change":"other-builds","date":"2026-12-30","commit":"32cb659","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":590}],"items":[],"overrides":[],"reviews":{"code":{"how":"ran","note":"","date":"2026-12-30"},"security":{"how":"ran","note":"whole branch reviewed: no high or medium issue in this change","date":"2026-12-30"}},"securityNeed":{"needed":true,"why":"plugins/kit/scripts/sessions.mjs. risky code: child_process in evals/close/cases.yaml, child_process in evals/verify/cases.yaml, spawnSync( in evals/verify/cases.yaml, child_process in plugins/kit/scripts/agreement.mjs, spawnSync( in plugins/kit/scripts/agreement.mjs and 2 more"},"result":"pass","code":"513f54517bba81398b1d3f080b90329fd6d7450f","scenarioCheck":[{"capability":"change-close","scenario":"One change was waiting","name":"change-close: One change was waiting","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"change-close","scenario":"Not merged","name":"change-close: Not merged","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"change-close","scenario":"Waits for two","name":"change-close: Waits for two","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"project-status","scenario":"Two builds in worktrees","name":"project-status: Two builds in worktrees","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"project-status","scenario":"One session","name":"project-status: One session","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"project-status","scenario":"Stopped test run","name":"project-status: Stopped test run","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"quality-gates","scenario":"Second verify","name":"quality-gates: Second verify","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"quality-gates","scenario":"Waiting","name":"quality-gates: Waiting","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"quality-gates","scenario":"Crashed run","name":"quality-gates: Crashed run","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"skill-routing","scenario":"Not merged yet","name":"skill-routing: Not merged yet","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"skill-routing","scenario":"Merged now","name":"skill-routing: Merged now","status":"named","test":"tests/kit/sessions.test.mjs"},{"capability":"skill-routing","scenario":"Unknown name","name":"skill-routing: Unknown name","status":"named","test":"tests/kit/sessions.test.mjs"}],"webUi":true,"resolved":[{"item":"C1","what":"code review (medium)","detail":"close.mjs summary: says a waiting change can go on while it still waits for another unmerged change","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C2","what":"code review (medium)","detail":"verify run --wait: the running report is written only after the wait, so reviews can't be recorded for up to an hour","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C3","what":"code review (medium)","detail":"sessions.mjs waitForOthers: two sessions that both wait can start together, in the gap between the waiting and the running note","note":"fixed in b4d858c","date":"2026-12-30"},{"item":"C4","what":"code review (low)","detail":"second review: two waiting runs that start at the same moment can still run together, and a live note can be removed","note":"fixed in b4d858c","date":"2026-12-30"}],"docsSync":{"date":"2026-12-30","docsUpdated":{"commit":"b4d858c","date":"2026-12-30"},"codeCommitsSince":0,"receipt":false,"proposed":2,"written":2,"declined":0,"leftOut":0,"unplanned":[]}} -->
