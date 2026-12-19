# Verify: archive-gate-code-after-verify

result: pass
date: 2026-12-18
commit: 56e3390
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | Two fresh review agents read the gate code and diff for security and correctness; the built-in /security-review was not run on this small change |
| code | substitute | Two fresh review agents (findings above), plus the smoke test, which caught the .claude/kit.json false block |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

## Scenarios

6 scenario(s): 6 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| quality-gates: Code edited after verify | tests/kit/hooks.test.mjs |
| quality-gates: Plan, notes and report edits after verify | tests/kit/hooks.test.mjs |
| quality-gates: Verified before the code was committed | tests/kit/hooks.test.mjs |
| quality-gates: Re-run clears it | tests/kit/hooks.test.mjs |
| quality-gates: Kit project in a subfolder of a bigger repository | tests/kit/hooks.test.mjs |
| quality-gates: Report from before this check | tests/kit/hooks.test.mjs |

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
| S1 | security review (medium) - verify.mjs changedAfterVerify: a crafted commit value in verify.md (--output=<file>) reached git diff as an option | fixed in 56e3390 | 2026-12-18 |
| C1 | code review (high) - verify.mjs: comparing the report's commit with the working tree blocked code verified before it was committed, blocked after merges and in subfolder projects, and missed new files | fixed in 56e3390 | 2026-12-18 |
| C2 | code review (high) - verify.mjs codeTree: files verify's later steps and the kit write (Impeccable files, .claude/kit.json, .gitignore, custom knowledge folder) blocked the archive | fixed in 56e3390 | 2026-12-18 |
| C3 | code review (medium) - verify.mjs codeTree: a fixed scratch index name let a leftover lock switch the check off and let two runs collide | fixed in 56e3390 | 2026-12-18 |

<!-- kit-verify-data {"change":"archive-gate-code-after-verify","date":"2026-12-18","commit":"56e3390","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"security":{"how":"substitute","note":"Two fresh review agents read the gate code and diff for security and correctness; the built-in /security-review was not run on this small change","date":"2026-12-18"},"code":{"how":"substitute","note":"Two fresh review agents (findings above), plus the smoke test, which caught the .claude/kit.json false block","date":"2026-12-18"}},"scenarioCheck":[{"capability":"quality-gates","scenario":"Code edited after verify","name":"quality-gates: Code edited after verify","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Plan, notes and report edits after verify","name":"quality-gates: Plan, notes and report edits after verify","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Verified before the code was committed","name":"quality-gates: Verified before the code was committed","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Re-run clears it","name":"quality-gates: Re-run clears it","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Kit project in a subfolder of a bigger repository","name":"quality-gates: Kit project in a subfolder of a bigger repository","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Report from before this check","name":"quality-gates: Report from before this check","status":"named","test":"tests/kit/hooks.test.mjs"}],"webUi":false,"result":"pass","scenarios":{"quality-gates: Code edited after verify":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-18"},"quality-gates: Plan, notes and report edits after verify":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-18"},"quality-gates: Re-run clears it":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-18"},"quality-gates: Verify commit no longer known":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-18"}},"code":"4c4df732f4d98931b5a6453948e60b983c605948","resolved":[{"item":"S1","what":"security review (medium)","detail":"verify.mjs changedAfterVerify: a crafted commit value in verify.md (--output=<file>) reached git diff as an option","note":"fixed in 56e3390","date":"2026-12-18"},{"item":"C1","what":"code review (high)","detail":"verify.mjs: comparing the report's commit with the working tree blocked code verified before it was committed, blocked after merges and in subfolder projects, and missed new files","note":"fixed in 56e3390","date":"2026-12-18"},{"item":"C2","what":"code review (high)","detail":"verify.mjs codeTree: files verify's later steps and the kit write (Impeccable files, .claude/kit.json, .gitignore, custom knowledge folder) blocked the archive","note":"fixed in 56e3390","date":"2026-12-18"},{"item":"C3","what":"code review (medium)","detail":"verify.mjs codeTree: a fixed scratch index name let a leftover lock switch the check off and let two runs collide","note":"fixed in 56e3390","date":"2026-12-18"}]} -->
