# Verify: security-trigger-wider

result: pass
date: 2026-12-20
commit: 2e2abaf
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

reach medium, undo low, safety medium; chosen: scenario-check, spec-review

ui review: not chosen, so the design check didn't run either

## Scenarios

8 scenario(s): 8 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| quality-gates: Copy and layout change | tests/kit/verify.test.mjs |
| quality-gates: Upload route changed | tests/kit/verify.test.mjs |
| quality-gates: User asks anyway | tests/kit/verify.test.mjs |
| quality-gates: Risky file names | tests/kit/verify.test.mjs |
| quality-gates: CI and deploy files | tests/kit/verify.test.mjs |
| quality-gates: New package | tests/kit/verify.test.mjs |
| quality-gates: Risky code in an ordinary file | tests/kit/verify.test.mjs |
| quality-gates: Safety rated high | tests/kit/verify.test.mjs |

## Docs sync

docs last updated: 2026-12-20 (825a217); code commits since: 1; no apply receipt  (date: 2026-12-20)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 4 | 4 | 0 | 0 |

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
| V1 | review against the spec (low) - Reason names new Function( as newFunction( (spaces stripped) | fixed in 2e2abaf | 2026-12-20 |
| V2 | review against the spec (low) - Prefix Dockerfile names (prod.Dockerfile, api.dockerfile) not caught | fixed in 2e2abaf | 2026-12-20 |
| V3 | review against the spec (low) - Unreadable package.json shows as new package: couldn't read package.json | fixed in 2e2abaf | 2026-12-20 |
| V4 | review against the spec (low) - Verify skill still says the run prints security review needed: <files>, the reason can be a package or risky code | fixed in 2e2abaf | 2026-12-20 |
| C1 | code review (high) - Large diff (over 1 MB output) or about 3000 paths on Windows makes git fail, riskyCode returns nothing: fails open | fixed in 2e2abaf | 2026-12-20 |
| C2 | code review (high) - +++ header parsing breaks with diff.mnemonicPrefix, diff.noprefix or quoted non-ASCII paths: every added line ignored | fixed in 2e2abaf | 2026-12-20 |
| C3 | code review (medium) - Quoted paths and repo-root vs current-folder paths: in a subfolder project or a non-ASCII folder, newPackages and riskyCode read nothing | fixed in 2e2abaf | 2026-12-20 |
| C4 | code review (medium) - An added line starting with ++ is read as a file header and hides the rest of that file | fixed in 2e2abaf | 2026-12-20 |
| S1 | security review (low) - File names read as pathspecs: a file named :(exclude)src hides src from the diff (not on Windows) | fixed in 2e2abaf | 2026-12-20 |
| S2 | security review (low) - Symlinked package.json or code file is followed: /dev/zero or a FIFO can hang the read | fixed in 2e2abaf | 2026-12-20 |
| C5 | code review (low) - Untracked code file over 200 KB skipped without a word | fixed in 2e2abaf | 2026-12-20 |
| C6 | code review (low) - With no base commit, every dependency of a changed package.json counts as new | fixed in 2e2abaf | 2026-12-20 |
| C8 | code review (low) - baseCommit computed again in each helper, about 20 extra git calls per run | fixed in 2e2abaf | 2026-12-20 |

## Kept (your call)

| Id | Item | Reason | Date |
|---|---|---|---|
| C7 | code review (low) - server, actions, schema and storage words make most SvelteKit changes need the review | User keeps it: SvelteKit server files run on the server and load data, and a missed review costs more than an extra one | 2026-12-20 |

<!-- kit-verify-data {"change":"security-trigger-wider","date":"2026-12-20","commit":"2e2abaf","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":455}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"","date":"2026-12-20"},"code":{"how":"ran","note":"","date":"2026-12-20"},"spec":{"how":"ran","note":"","date":"2026-12-20"}},"securityNeed":{"needed":true,"why":"risky code: spawnSync( in plugins/kit/scripts/verify.mjs, child_process in plugins/kit/scripts/verify.mjs, innerHTML in plugins/kit/scripts/verify.mjs, outerHTML in plugins/kit/scripts/verify.mjs, insertAdjacentHTML in plugins/kit/scripts/verify.mjs and 1 more"},"result":"pass","resolved":[{"item":"V1","what":"review against the spec (low)","detail":"Reason names new Function( as newFunction( (spaces stripped)","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"V2","what":"review against the spec (low)","detail":"Prefix Dockerfile names (prod.Dockerfile, api.dockerfile) not caught","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"V3","what":"review against the spec (low)","detail":"Unreadable package.json shows as new package: couldn't read package.json","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"V4","what":"review against the spec (low)","detail":"Verify skill still says the run prints security review needed: <files>, the reason can be a package or risky code","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C1","what":"code review (high)","detail":"Large diff (over 1 MB output) or about 3000 paths on Windows makes git fail, riskyCode returns nothing: fails open","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C2","what":"code review (high)","detail":"+++ header parsing breaks with diff.mnemonicPrefix, diff.noprefix or quoted non-ASCII paths: every added line ignored","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C3","what":"code review (medium)","detail":"Quoted paths and repo-root vs current-folder paths: in a subfolder project or a non-ASCII folder, newPackages and riskyCode read nothing","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C4","what":"code review (medium)","detail":"An added line starting with ++ is read as a file header and hides the rest of that file","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"S1","what":"security review (low)","detail":"File names read as pathspecs: a file named :(exclude)src hides src from the diff (not on Windows)","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"S2","what":"security review (low)","detail":"Symlinked package.json or code file is followed: /dev/zero or a FIFO can hang the read","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C5","what":"code review (low)","detail":"Untracked code file over 200 KB skipped without a word","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C6","what":"code review (low)","detail":"With no base commit, every dependency of a changed package.json counts as new","note":"fixed in 2e2abaf","date":"2026-12-20"},{"item":"C8","what":"code review (low)","detail":"baseCommit computed again in each helper, about 20 extra git calls per run","note":"fixed in 2e2abaf","date":"2026-12-20"}],"code":"a86438b4e14f4157e4e6472522a69b6d446043fe","scenarioCheck":[{"capability":"quality-gates","scenario":"Copy and layout change","name":"quality-gates: Copy and layout change","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"Upload route changed","name":"quality-gates: Upload route changed","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"User asks anyway","name":"quality-gates: User asks anyway","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"Risky file names","name":"quality-gates: Risky file names","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"CI and deploy files","name":"quality-gates: CI and deploy files","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"New package","name":"quality-gates: New package","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Risky code in an ordinary file","name":"quality-gates: Risky code in an ordinary file","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Safety rated high","name":"quality-gates: Safety rated high","status":"named","test":"tests/kit/verify.test.mjs"}],"webUi":true,"safeguards":{"date":"2026-12-20","ratings":{"reach":{"level":"medium","why":"Every kit project's verify uses this trigger"},"undo":{"level":"low","why":"One function and a pattern, reverted with one commit"},"safety":{"level":"medium","why":"A missed trigger skips a security review, but the reviews still run on request"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","spec-review"]},"scenarios":{"quality-gates: Copy and layout change":{"test":"tests/kit/verify.test.mjs","date":"2026-12-20"},"quality-gates: Upload route changed":{"test":"tests/kit/verify.test.mjs","date":"2026-12-20"},"quality-gates: User asks anyway":{"test":"tests/kit/verify.test.mjs","date":"2026-12-20"}},"kept":[{"item":"C7","what":"code review (low)","detail":"server, actions, schema and storage words make most SvelteKit changes need the review","severity":"low","reason":"User keeps it: SvelteKit server files run on the server and load data, and a missed review costs more than an extra one","date":"2026-12-20"}],"docsSync":{"date":"2026-12-20","docsUpdated":{"commit":"825a217","date":"2026-12-20"},"codeCommitsSince":1,"receipt":false,"proposed":4,"written":4,"declined":0,"leftOut":0,"unplanned":[]}} -->
