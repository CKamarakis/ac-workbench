# Verify: shortlist-and-storybook-pin

result: pass
date: 2026-12-23
commit: f55aec8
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

14 scenario(s): 9 with a test, 4 checked by hand, 1 without a test

| Scenario | Checked by |
|---|---|
| design-system: Shared props | tests/kit/design-system.test.mjs |
| design-system: Name alone | tests/kit/design-system.test.mjs |
| design-system: Answered group not asked again | tests/kit/design-system.test.mjs |
| design-system: Kept apart | tests/kit/design-system.test.mjs |
| design-system: Popup props alone | tests/kit/design-system.test.mjs |
| design-system: Popup props with other shared props | tests/kit/design-system.test.mjs |
| design-system: Offered | by hand: unchanged by this change, checked by hand at component-page (2026-12-21): headless run on a clean Acme copy offered the page and installed nothing |
| design-system: Declined | tests/kit/design-system.test.mjs |
| design-system: Files listed after setup | by hand: unchanged by this change, checked by hand at component-page (2026-12-21): Acme trial rerun listed every changed and added file |
| design-system: Uncommitted changes first | by hand: unchanged by this change, checked by hand at component-page (2026-12-21): headless run with README.md changed asked to commit first |
| design-system: Setup fails partway | by hand: unchanged by this change, checked by hand at component-page (2026-12-21): headless run with an unreachable npm registry showed the error and undid nothing |
| design-system: Tested Storybook version installed | tests/kit/design-system.test.mjs |
| design-system: No tested version on record | tests/kit/design-system.test.mjs |
| design-system: Windows blocks a file | no test |

## Docs sync

docs last updated: 2026-12-23 (ddce4d1); code commits since: 2; no apply receipt  (date: 2026-12-23)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 0 | 0 | 0 | 3 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

| Id | Item | Detail |
|---|---|---|
| N:design-system: Windows blocks a file | scenario without a test | design-system: Windows blocks a file |

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| C1 | code review (medium) - design-system.mjs shortlist \| popup props left out of uncommon() also shrink 'small', so a popup with {open,onOpenChange,side,value,label} now links to {value,label,x,y,z} on 2 shared props: a new false group | fixed in e98deea | 2026-12-23 |
| C2 | code review (medium) - design-system.mjs storybookInstall \| package manager read only from a lockfile in --dir: an app in a pnpm/yarn/bun workspace (lockfile at the repo root) gets npm, and package.json packageManager is ignored | fixed in e98deea | 2026-12-23 |

<!-- kit-verify-data {"change":"shortlist-and-storybook-pin","date":"2026-12-23","commit":"f55aec8","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":463}],"items":[{"id":"N:design-system: Windows blocks a file","level":"ADVISORY","what":"scenario without a test","detail":"design-system: Windows blocks a file","source":"scenarios"}],"overrides":[],"reviews":{"security":{"how":"not needed","note":"no risky files, no new packages, no risky code","date":"2026-12-23"},"code":{"how":"ran","note":"","date":"2026-12-23"}},"securityNeed":{"needed":false,"why":"no risky files, no new packages, no risky code"},"result":"pass","scenarios":{"design-system: Offered":{"byHand":true,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run on a clean Acme copy offered the page and installed nothing","date":"2026-12-23"},"design-system: Files listed after setup":{"byHand":true,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): Acme trial rerun listed every changed and added file","date":"2026-12-23"},"design-system: Uncommitted changes first":{"byHand":true,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run with README.md changed asked to commit first","date":"2026-12-23"},"design-system: Setup fails partway":{"byHand":true,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run with an unreachable npm registry showed the error and undid nothing","date":"2026-12-23"}},"scenarioCheck":[{"capability":"design-system","scenario":"Shared props","name":"design-system: Shared props","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Name alone","name":"design-system: Name alone","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Answered group not asked again","name":"design-system: Answered group not asked again","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Kept apart","name":"design-system: Kept apart","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Popup props alone","name":"design-system: Popup props alone","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Popup props with other shared props","name":"design-system: Popup props with other shared props","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Offered","name":"design-system: Offered","status":"by-hand","test":null,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run on a clean Acme copy offered the page and installed nothing"},{"capability":"design-system","scenario":"Declined","name":"design-system: Declined","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Files listed after setup","name":"design-system: Files listed after setup","status":"by-hand","test":null,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): Acme trial rerun listed every changed and added file"},{"capability":"design-system","scenario":"Uncommitted changes first","name":"design-system: Uncommitted changes first","status":"by-hand","test":null,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run with README.md changed asked to commit first"},{"capability":"design-system","scenario":"Setup fails partway","name":"design-system: Setup fails partway","status":"by-hand","test":null,"note":"unchanged by this change, checked by hand at component-page (2026-12-21): headless run with an unreachable npm registry showed the error and undid nothing"},{"capability":"design-system","scenario":"Tested Storybook version installed","name":"design-system: Tested Storybook version installed","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"No tested version on record","name":"design-system: No tested version on record","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Windows blocks a file","name":"design-system: Windows blocks a file","status":"missing","test":null}],"docsSync":{"date":"2026-12-23","docsUpdated":{"commit":"ddce4d1","date":"2026-12-23"},"codeCommitsSince":2,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":3,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (medium)","detail":"design-system.mjs shortlist | popup props left out of uncommon() also shrink 'small', so a popup with {open,onOpenChange,side,value,label} now links to {value,label,x,y,z} on 2 shared props: a new false group","note":"fixed in e98deea","date":"2026-12-23"},{"item":"C2","what":"code review (medium)","detail":"design-system.mjs storybookInstall | package manager read only from a lockfile in --dir: an app in a pnpm/yarn/bun workspace (lockfile at the repo root) gets npm, and package.json packageManager is ignored","note":"fixed in e98deea","date":"2026-12-23"}],"code":"b210e6375a60ce132bf1da456a414984944e7e91","webUi":true} -->
