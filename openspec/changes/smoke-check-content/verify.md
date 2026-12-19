# Verify: smoke-check-content

result: pass
date: 2026-12-19
commit: 60b28a7
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran | /security-review on the committed branch (c120852..HEAD), no findings |
| code | ran |  |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

## Scenarios

5 scenario(s): 5 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| kit-self-test: Script changed since last pass | tools/smoke-check.test.mjs |
| kit-self-test: Only docs changed | tools/smoke-check.test.mjs |
| kit-self-test: Never passed | tools/smoke-check.test.mjs |
| kit-self-test: Passed on uncommitted files | tools/smoke-check.test.mjs |
| kit-self-test: Pass recorded by an older kit | tools/smoke-check.test.mjs |

## Docs sync

Not run yet.

## HARD (blocks archive)

None.

## ADVISORY (your call)

None.

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| C1 | code review (medium) - verify SKILL.md step 3: the new uncommitted-code rule skipped /security-review on a partly committed change, so the committed part got no security review | fixed on branch loose-ends-fixes: skip only when none of the code is committed, run it plus a by-hand review when part is | 2026-12-19 |

<!-- kit-verify-data {"change":"smoke-check-content","date":"2026-12-19","commit":"60b28a7","code":"7ab0d519bcc88e3788e36ee3474d87fc41823c83","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"/security-review on the committed branch (c120852..HEAD), no findings","date":"2026-12-19"},"code":{"how":"ran","note":"","date":"2026-12-19"}},"scenarioCheck":[{"capability":"kit-self-test","scenario":"Script changed since last pass","name":"kit-self-test: Script changed since last pass","status":"recorded","test":"tools/smoke-check.test.mjs","note":""},{"capability":"kit-self-test","scenario":"Only docs changed","name":"kit-self-test: Only docs changed","status":"named","test":"tools/smoke-check.test.mjs"},{"capability":"kit-self-test","scenario":"Never passed","name":"kit-self-test: Never passed","status":"recorded","test":"tools/smoke-check.test.mjs","note":""},{"capability":"kit-self-test","scenario":"Passed on uncommitted files","name":"kit-self-test: Passed on uncommitted files","status":"recorded","test":"tools/smoke-check.test.mjs","note":""},{"capability":"kit-self-test","scenario":"Pass recorded by an older kit","name":"kit-self-test: Pass recorded by an older kit","status":"recorded","test":"tools/smoke-check.test.mjs","note":""}],"webUi":false,"result":"pass","scenarios":{"kit-self-test: Script changed since last pass":{"test":"tools/smoke-check.test.mjs","date":"2026-12-19"},"kit-self-test: Never passed":{"test":"tools/smoke-check.test.mjs","date":"2026-12-19"},"kit-self-test: Passed on uncommitted files":{"test":"tools/smoke-check.test.mjs","date":"2026-12-19"},"kit-self-test: Pass recorded by an older kit":{"test":"tools/smoke-check.test.mjs","date":"2026-12-19"}},"resolved":[{"item":"C1","what":"code review (medium)","detail":"verify SKILL.md step 3: the new uncommitted-code rule skipped /security-review on a partly committed change, so the committed part got no security review","note":"fixed on branch loose-ends-fixes: skip only when none of the code is committed, run it plus a by-hand review when part is","date":"2026-12-19"}]} -->
