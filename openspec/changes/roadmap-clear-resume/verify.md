# Verify: roadmap-clear-resume

result: pass
date: 2026-12-19
commit: c120852
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | /security-review saw an empty diff because the change is uncommitted; reviewed the working-tree diff of docs.mjs and roadmap.mjs by hand: no exec, no path built from --spec, no findings |
| code | ran |  |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

## Scenarios

3 scenario(s): 3 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| roadmap: Note cleared by a status change | tests/kit/roadmap-tracks.test.mjs |
| roadmap: Note cleared by a switch | tests/kit/roadmap-tracks.test.mjs |
| roadmap: Note kept when paused | tests/kit/roadmap-tracks.test.mjs |

## Docs sync

docs last updated: never committed; code commits since: unknown; no apply receipt  (date: 2026-12-19)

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
| C1 | code review (medium) - roadmap.mjs setStatus: the Resume note is removed without being shown, at the moment it's needed; return the removed note and print it, and have /kit:roadmap show it when a milestone starts | fixed on branch loose-ends-fixes before commit, with tests in tests/kit/roadmap-tracks.test.mjs | 2026-12-19 |
| C2 | code review (low) - roadmap.mjs notesWithoutResume: removes only the first Resume: line under Notes and doesn't skip <!-- --> comments, while readMilestone skips comments and keeps the last one, so a hand-edited second note or a commented example can survive | fixed on branch loose-ends-fixes before commit, with tests in tests/kit/roadmap-tracks.test.mjs | 2026-12-19 |

<!-- kit-verify-data {"change":"roadmap-clear-resume","date":"2026-12-19","commit":"c120852","code":"6913af552eea8f2f26704182018b783a8d7bd3b7","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"security":{"how":"substitute","note":"/security-review saw an empty diff because the change is uncommitted; reviewed the working-tree diff of docs.mjs and roadmap.mjs by hand: no exec, no path built from --spec, no findings","date":"2026-12-19"},"code":{"how":"ran","note":"","date":"2026-12-19"}},"scenarioCheck":[{"capability":"roadmap","scenario":"Note cleared by a status change","name":"roadmap: Note cleared by a status change","status":"recorded","test":"tests/kit/roadmap-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Note cleared by a switch","name":"roadmap: Note cleared by a switch","status":"recorded","test":"tests/kit/roadmap-tracks.test.mjs","note":""},{"capability":"roadmap","scenario":"Note kept when paused","name":"roadmap: Note kept when paused","status":"recorded","test":"tests/kit/roadmap-tracks.test.mjs","note":""}],"webUi":false,"result":"pass","scenarios":{"roadmap: Note cleared by a status change":{"test":"tests/kit/roadmap-tracks.test.mjs","date":"2026-12-19"},"roadmap: Note cleared by a switch":{"test":"tests/kit/roadmap-tracks.test.mjs","date":"2026-12-19"},"roadmap: Note kept when paused":{"test":"tests/kit/roadmap-tracks.test.mjs","date":"2026-12-19"}},"docsSync":{"date":"2026-12-19","docsUpdated":null,"codeCommitsSince":null,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":0,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (medium)","detail":"roadmap.mjs setStatus: the Resume note is removed without being shown, at the moment it's needed; return the removed note and print it, and have /kit:roadmap show it when a milestone starts","note":"fixed on branch loose-ends-fixes before commit, with tests in tests/kit/roadmap-tracks.test.mjs","date":"2026-12-19"},{"item":"C2","what":"code review (low)","detail":"roadmap.mjs notesWithoutResume: removes only the first Resume: line under Notes and doesn't skip <!-- --\u003e comments, while readMilestone skips comments and keeps the last one, so a hand-edited second note or a commented example can survive","note":"fixed on branch loose-ends-fixes before commit, with tests in tests/kit/roadmap-tracks.test.mjs","date":"2026-12-19"}]} -->
