# Verify: agent-tracks

result: pass
date: 2026-12-18
commit: a93d2cd
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | Change already merged into main, so /security-review sees an empty branch diff. Reviewed commit 9a2d141 by hand: track IDs are checked against real milestones before they are saved, explore slugs are limited to [a-z0-9-], git runs through spawnSync with argument arrays and no shell. No findings. |
| code | substitute | Change already merged into main, so /code-review sees an empty branch diff. Reviewed the diff of 9a2d141 by hand. |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

ui review: not chosen

## Scenarios

12 scenario(s): 11 with a test, 1 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| project-status: Two tracks | tests/kit/agent-tracks.test.mjs |
| roadmap: Set and show the track | tests/kit/agent-tracks.test.mjs |
| roadmap: Track from the branch | tests/kit/agent-tracks.test.mjs |
| roadmap: Unknown milestone refused | tests/kit/agent-tracks.test.mjs |
| roadmap: Off-track note | tests/kit/agent-tracks.test.mjs |
| roadmap: Now per track | tests/kit/agent-tracks.test.mjs |
| roadmap: Two branches add drift rows | tests/kit/agent-tracks.test.mjs |
| skill-routing: Stays on the track | tests/kit/agent-tracks.test.mjs |
| skill-routing: Last task | tests/kit/agent-tracks.test.mjs |
| skill-routing: Out of tasks | tests/kit/agent-tracks.test.mjs |
| skill-routing: Track unknown | tests/kit/agent-tracks.test.mjs |
| skill-routing: Off-track fix | by hand: Checked the routing rule text (golden file test) and the roadmap skill's 'Work goes off the plan' rule. How agents follow it is tested in the Acme trial (M28 T3). |

## Docs sync

docs last updated: 2026-12-18 (9a2d141); code commits since: 0; no apply receipt  (date: 2026-12-18)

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
| C1 | code review (low) - next.mjs suggest: a remembered explore track whose record is now in a PRD gives 'No open explore named X' instead of saying it moved to a PRD | fixed in a93d2cd | 2026-12-18 |
| C2 | code review (low) - lanes.mjs ROUTER_RULE names 'roadmap.mjs track' without the plugin path; the next and roadmap skills carry the full path | fixed in a93d2cd | 2026-12-18 |

<!-- kit-verify-data {"change":"agent-tracks","date":"2026-12-18","commit":"a93d2cd","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"security":{"how":"substitute","note":"Change already merged into main, so /security-review sees an empty branch diff. Reviewed commit 9a2d141 by hand: track IDs are checked against real milestones before they are saved, explore slugs are limited to [a-z0-9-], git runs through spawnSync with argument arrays and no shell. No findings.","date":"2026-12-18"},"code":{"how":"substitute","note":"Change already merged into main, so /code-review sees an empty branch diff. Reviewed the diff of 9a2d141 by hand.","date":"2026-12-18"}},"scenarioCheck":[{"capability":"project-status","scenario":"Two tracks","name":"project-status: Two tracks","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Set and show the track","name":"roadmap: Set and show the track","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Track from the branch","name":"roadmap: Track from the branch","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Unknown milestone refused","name":"roadmap: Unknown milestone refused","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Off-track note","name":"roadmap: Off-track note","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Now per track","name":"roadmap: Now per track","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Two branches add drift rows","name":"roadmap: Two branches add drift rows","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"skill-routing","scenario":"Stays on the track","name":"skill-routing: Stays on the track","status":"named","test":"tests/kit/agent-tracks.test.mjs"},{"capability":"skill-routing","scenario":"Last task","name":"skill-routing: Last task","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"skill-routing","scenario":"Out of tasks","name":"skill-routing: Out of tasks","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"skill-routing","scenario":"Track unknown","name":"skill-routing: Track unknown","status":"recorded","test":"tests/kit/agent-tracks.test.mjs","note":""},{"capability":"skill-routing","scenario":"Off-track fix","name":"skill-routing: Off-track fix","status":"by-hand","test":null,"note":"Checked the routing rule text (golden file test) and the roadmap skill's 'Work goes off the plan' rule. How agents follow it is tested in the Acme trial (M28 T3)."}],"webUi":true,"result":"pass","scenarios":{"project-status: Two tracks":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Set and show the track":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Track from the branch":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Unknown milestone refused":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Off-track note":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Now per track":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"roadmap: Two branches add drift rows":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"skill-routing: Last task":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"skill-routing: Out of tasks":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"skill-routing: Track unknown":{"test":"tests/kit/agent-tracks.test.mjs","date":"2026-12-18"},"skill-routing: Off-track fix":{"byHand":true,"note":"Checked the routing rule text (golden file test) and the roadmap skill's 'Work goes off the plan' rule. How agents follow it is tested in the Acme trial (M28 T3).","date":"2026-12-18"}},"docsSync":{"date":"2026-12-18","docsUpdated":{"commit":"9a2d141","date":"2026-12-18"},"codeCommitsSince":0,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":0,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (low)","detail":"next.mjs suggest: a remembered explore track whose record is now in a PRD gives 'No open explore named X' instead of saying it moved to a PRD","note":"fixed in a93d2cd","date":"2026-12-18"},{"item":"C2","what":"code review (low)","detail":"lanes.mjs ROUTER_RULE names 'roadmap.mjs track' without the plugin path; the next and roadmap skills carry the full path","note":"fixed in a93d2cd","date":"2026-12-18"}]} -->
