# Verify: impeccable-design-md

result: pass
date: 2026-12-23
commit: 2f13fdf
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

22 scenario(s): 19 with a test, 3 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| design-system: Entry written | tests/kit/design-system.test.mjs |
| design-system: Entry too long | tests/kit/design-system.test.mjs |
| design-system: Entry without a file | tests/kit/design-system.test.mjs |
| design-system: File lines lost after a refresh | tests/kit/design-system.test.mjs |
| design-system: Compacted DESIGN.md read | tests/kit/design-system.test.mjs |
| design-system: Map without its full text | tests/kit/design-system.test.mjs |
| design-system: Entry added after a compaction | by hand: headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): entry written to .impeccable/design-full.md, DESIGN.md hash unchanged, map note said once |
| design-system: Description shown | tests/kit/design-system.test.mjs |
| design-system: DESIGN.md edited | tests/kit/design-system.test.mjs |
| design-system: Heading renamed | tests/kit/design-system.test.mjs |
| design-system: Compacted DESIGN.md on the page | tests/kit/design-system.test.mjs |
| design-system: Page set up by an older kit | tests/kit/design-system.test.mjs |
| design-system: Offered after registration | tests/kit/lanes.test.mjs |
| design-system: No companion file | by hand: headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): without .impeccable/design.json no refresh was offered, and it said why |
| design-system: Never stamped by the kit | tests/kit/lanes.test.mjs |
| design-system: Note explained | by hand: headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): design-md-sprawl explained once in both runs, nothing compacted, stalenessCheck untouched |
| design-system: User compacts anyway | tests/kit/design-system.test.mjs |
| quality-gates: New near-copy | tests/kit/design-system.test.mjs |
| quality-gates: Stale reference | tests/kit/design-system.test.mjs |
| quality-gates: UI review dropped | tests/kit/verify.test.mjs |
| quality-gates: No DESIGN.md | tests/kit/design-system.test.mjs |
| quality-gates: Compacted DESIGN.md | tests/kit/design-system.test.mjs |

## Docs sync

docs last updated: 2026-12-23 (08055e9); code commits since: 2; no apply receipt  (date: 2026-12-23)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 2 | 2 | 0 | 4 |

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
| C1 | code review (medium) - skills/design-system/SKILL.md:57, scripts/design-system.mjs pageFiles \| a page set up on 2.6.0 keeps its old .storybook/design-md.ts (page-files never overwrites, step 9 runs it only when the file is missing), so after a compaction every docs page shows the missing-section note | fixed in bd7ab7d | 2026-12-23 |

<!-- kit-verify-data {"change":"impeccable-design-md","date":"2026-12-23","commit":"2f13fdf","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":685}],"items":[],"overrides":[],"reviews":{"security":{"how":"not needed","note":"no risky files, no new packages, no risky code","date":"2026-12-23"},"code":{"how":"ran","note":"","date":"2026-12-23"}},"securityNeed":{"needed":false,"why":"no risky files, no new packages, no risky code"},"result":"pass","scenarios":{"design-system: User compacts anyway":{"test":"tests/kit/design-system.test.mjs","date":"2026-12-23"},"design-system: Never stamped by the kit":{"test":"tests/kit/lanes.test.mjs","date":"2026-12-23"},"design-system: Offered after registration":{"test":"tests/kit/lanes.test.mjs","date":"2026-12-23"},"design-system: Entry added after a compaction":{"byHand":true,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): entry written to .impeccable/design-full.md, DESIGN.md hash unchanged, map note said once","date":"2026-12-23"},"design-system: No companion file":{"byHand":true,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): without .impeccable/design.json no refresh was offered, and it said why","date":"2026-12-23"},"design-system: Note explained":{"byHand":true,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): design-md-sprawl explained once in both runs, nothing compacted, stalenessCheck untouched","date":"2026-12-23"},"design-system: Page set up by an older kit":{"test":"tests/kit/design-system.test.mjs","date":"2026-12-23"}},"scenarioCheck":[{"capability":"design-system","scenario":"Entry written","name":"design-system: Entry written","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Entry too long","name":"design-system: Entry too long","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Entry without a file","name":"design-system: Entry without a file","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"File lines lost after a refresh","name":"design-system: File lines lost after a refresh","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Compacted DESIGN.md read","name":"design-system: Compacted DESIGN.md read","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Map without its full text","name":"design-system: Map without its full text","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Entry added after a compaction","name":"design-system: Entry added after a compaction","status":"by-hand","test":null,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): entry written to .impeccable/design-full.md, DESIGN.md hash unchanged, map note said once"},{"capability":"design-system","scenario":"Description shown","name":"design-system: Description shown","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"DESIGN.md edited","name":"design-system: DESIGN.md edited","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Heading renamed","name":"design-system: Heading renamed","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Compacted DESIGN.md on the page","name":"design-system: Compacted DESIGN.md on the page","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Page set up by an older kit","name":"design-system: Page set up by an older kit","status":"recorded","test":"tests/kit/design-system.test.mjs","note":""},{"capability":"design-system","scenario":"Offered after registration","name":"design-system: Offered after registration","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""},{"capability":"design-system","scenario":"No companion file","name":"design-system: No companion file","status":"by-hand","test":null,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): without .impeccable/design.json no refresh was offered, and it said why"},{"capability":"design-system","scenario":"Never stamped by the kit","name":"design-system: Never stamped by the kit","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""},{"capability":"design-system","scenario":"Note explained","name":"design-system: Note explained","status":"by-hand","test":null,"note":"headless /kit:design-system on two compacted Acme copies (evals/trials/impeccable-4.13.20-trial.md): design-md-sprawl explained once in both runs, nothing compacted, stalenessCheck untouched"},{"capability":"design-system","scenario":"User compacts anyway","name":"design-system: User compacts anyway","status":"recorded","test":"tests/kit/design-system.test.mjs","note":""},{"capability":"quality-gates","scenario":"New near-copy","name":"quality-gates: New near-copy","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"Stale reference","name":"quality-gates: Stale reference","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"UI review dropped","name":"quality-gates: UI review dropped","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"No DESIGN.md","name":"quality-gates: No DESIGN.md","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"Compacted DESIGN.md","name":"quality-gates: Compacted DESIGN.md","status":"named","test":"tests/kit/design-system.test.mjs"}],"code":"3bbba1256876833eb2c73556c17ecd22b73077ec","webUi":true,"docsSync":{"date":"2026-12-23","docsUpdated":{"commit":"08055e9","date":"2026-12-23"},"codeCommitsSince":2,"receipt":false,"proposed":2,"written":2,"declined":0,"leftOut":4,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (medium)","detail":"skills/design-system/SKILL.md:57, scripts/design-system.mjs pageFiles | a page set up on 2.6.0 keeps its old .storybook/design-md.ts (page-files never overwrites, step 9 runs it only when the file is missing), so after a compaction every docs page shows the missing-section note","note":"fixed in bd7ab7d","date":"2026-12-23"}]} -->
