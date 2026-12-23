# Verify: verify-not-code-setting

result: pass
date: 2026-12-23
commit: 5a02bec
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | not needed | no risky files, no new packages, no risky code |
| code | ran |  |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

ui review: not chosen, so the design check didn't run either

## Scenarios

2 scenario(s): 2 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| quality-gates: Project's own records after verify | tests/kit/hooks.test.mjs |
| quality-gates: Bad entry in the setting | tests/kit/hooks.test.mjs |

## Docs sync

docs last updated: 2026-12-23 (5a02bec); code commits since: 0; no apply receipt  (date: 2026-12-23)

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

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| C1 | code review (medium) - verify.mjs notCodeSetting \| entries like *, ., ** or */** match every file, so a typo turns the archive gate off for the whole project | fixed in 5a02bec | 2026-12-23 |
| C2 | code review (medium) - verify.mjs codeTree \| every entry is a glob, so a real folder name with [ ] * ? (Next.js app/[slug]/fixtures) isn't left out | fixed in 5a02bec | 2026-12-23 |
| C3 | code review (medium) - verify.mjs CLI \| with --json the run never names ignored not_code entries | fixed in 5a02bec | 2026-12-23 |
| C4 | code review (medium) - verify.mjs notCodeSetting \| a kit.json with a UTF-8 BOM (PowerShell 5.1) fails JSON.parse and the setting is silently lost; other kit readers strip the BOM | fixed in 5a02bec | 2026-12-23 |

<!-- kit-verify-data {"change":"verify-not-code-setting","date":"2026-12-23","commit":"5a02bec","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":545}],"items":[],"overrides":[],"reviews":{"security":{"how":"not needed","note":"no risky files, no new packages, no risky code","date":"2026-12-23"},"code":{"how":"ran","note":"","date":"2026-12-23"}},"securityNeed":{"needed":false,"why":"no risky files, no new packages, no risky code"},"result":"pass","resolved":[{"item":"C1","what":"code review (medium)","detail":"verify.mjs notCodeSetting | entries like *, ., ** or */** match every file, so a typo turns the archive gate off for the whole project","note":"fixed in 5a02bec","date":"2026-12-23"},{"item":"C2","what":"code review (medium)","detail":"verify.mjs codeTree | every entry is a glob, so a real folder name with [ ] * ? (Next.js app/[slug]/fixtures) isn't left out","note":"fixed in 5a02bec","date":"2026-12-23"},{"item":"C3","what":"code review (medium)","detail":"verify.mjs CLI | with --json the run never names ignored not_code entries","note":"fixed in 5a02bec","date":"2026-12-23"},{"item":"C4","what":"code review (medium)","detail":"verify.mjs notCodeSetting | a kit.json with a UTF-8 BOM (PowerShell 5.1) fails JSON.parse and the setting is silently lost; other kit readers strip the BOM","note":"fixed in 5a02bec","date":"2026-12-23"}],"docsSync":{"date":"2026-12-23","docsUpdated":{"commit":"5a02bec","date":"2026-12-23"},"codeCommitsSince":0,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":0,"unplanned":[]},"code":"6bcc6589f5e3c527c3cf82513ead75d9d2745c24","scenarioCheck":[{"capability":"quality-gates","scenario":"Project's own records after verify","name":"quality-gates: Project's own records after verify","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Bad entry in the setting","name":"quality-gates: Bad entry in the setting","status":"named","test":"tests/kit/hooks.test.mjs"}],"webUi":true} -->
