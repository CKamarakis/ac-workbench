# Verify: verify-repeat-failed-only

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
| security | ran | whole branch reviewed: nothing found in this change |
| code | ran | whole branch reviewed: nothing found in this change |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

ui review: not chosen, so the design check didn't run either

## Scenarios

6 scenario(s): 6 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| quality-gates: Re-run only to refresh the report | tests/kit/verify.test.mjs |
| quality-gates: Code changed | tests/kit/verify.test.mjs |
| quality-gates: Earlier run failed | tests/kit/verify.test.mjs |
| quality-gates: Report from another machine | tests/kit/verify.test.mjs |
| quality-gates: Passed on a repeat | tests/kit/verify.test.mjs |
| quality-gates: Kept until the code changes | tests/kit/verify.test.mjs |

## Docs sync

docs last updated: 2026-12-30 (30b6ff7); code commits since: 3; no apply receipt  (date: 2026-12-30)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 0 | 0 | 0 | 0 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

None.

## Overrides

None.

<!-- kit-verify-data {"change":"verify-repeat-failed-only","date":"2026-12-30","commit":"32cb659","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":589}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"whole branch reviewed: nothing found in this change","date":"2026-12-30"},"code":{"how":"ran","note":"whole branch reviewed: nothing found in this change","date":"2026-12-30"}},"securityNeed":{"needed":true,"why":"plugins/kit/scripts/sessions.mjs. risky code: child_process in evals/close/cases.yaml, child_process in evals/verify/cases.yaml, spawnSync( in evals/verify/cases.yaml, child_process in plugins/kit/scripts/agreement.mjs, spawnSync( in plugins/kit/scripts/agreement.mjs and 2 more"},"result":"pass","code":"513f54517bba81398b1d3f080b90329fd6d7450f","scenarioCheck":[{"capability":"quality-gates","scenario":"Re-run only to refresh the report","name":"quality-gates: Re-run only to refresh the report","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"Code changed","name":"quality-gates: Code changed","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Earlier run failed","name":"quality-gates: Earlier run failed","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Report from another machine","name":"quality-gates: Report from another machine","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"Passed on a repeat","name":"quality-gates: Passed on a repeat","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Kept until the code changes","name":"quality-gates: Kept until the code changes","status":"recorded","test":"tests/kit/verify.test.mjs","note":""}],"webUi":true,"scenarios":{"quality-gates: Re-run only to refresh the report":{"test":"tests/kit/verify.test.mjs","date":"2026-12-30"},"quality-gates: Report from another machine":{"test":"tests/kit/verify.test.mjs","date":"2026-12-30"},"quality-gates: Kept until the code changes":{"test":"tests/kit/verify.test.mjs","date":"2026-12-30"}},"docsSync":{"date":"2026-12-30","docsUpdated":{"commit":"30b6ff7","date":"2026-12-30"},"codeCommitsSince":3,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":0,"unplanned":[]}} -->
