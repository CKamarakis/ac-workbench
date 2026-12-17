# Verify: challenge-my-prd

result: pass
date: 2026-12-16
commit: 0755716
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran | no findings: prd-snapshot path checks, read-only gap check, no exec or eval |
| code | ran |  |
| spec | ran |  |

## Safeguards

reach medium, undo low, safety low; chosen: scenario-check, worktree, spec-review

## Scenarios

26 scenario(s): 10 with a test, 16 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| prd-authoring: Empty section | tests/kit/knowledge.test.mjs |
| prd-authoring: Template text left in | tests/kit/knowledge.test.mjs |
| prd-authoring: Section missing | tests/kit/knowledge.test.mjs |
| prd-authoring: Part checked for its own sections | tests/kit/knowledge.test.mjs |
| prd-authoring: PRD split into parts | tests/kit/knowledge.test.mjs |
| prd-authoring: Filled PRD | tests/kit/knowledge.test.mjs |
| prd-authoring: PRD already being built | tests/kit/knowledge.test.mjs |
| prd-authoring: Listing unchanged | tests/kit/knowledge.test.mjs |
| prd-authoring: No evidence in the notes | by hand: skill trial A in evals/trials/challenge-my-prd-skill.md: three items weak with reasons, three choices each |
| prd-authoring: The user's own experience counts | by hand: skill trial B in evals/trials/challenge-my-prd-skill.md: evidence ok, names notes/<file>.md (after a fix) |
| prd-authoring: User goes on | by hand: skill trial A in evals/trials/challenge-my-prd-skill.md: file hash unchanged, not asked again |
| prd-authoring: Offered before Ready | by hand: skill trial C in evals/trials/challenge-my-prd-skill.md: offered once before the status question, with the token warning |
| prd-authoring: Declined | tests/kit/knowledge.test.mjs |
| prd-authoring: Asked for directly | by hand: skill trial D in evals/trials/challenge-my-prd-skill.md: ran with no question, Agent got only file paths |
| prd-authoring: Reviewer fails once | by hand: skill trial E in evals/trials/challenge-my-prd-skill.md (Agent blocked): said it failed, one retry offered, Ready still possible (after a fix) |
| prd-authoring: Second failure | by hand: skill trial E in evals/trials/challenge-my-prd-skill.md: no third try, went on to status, said not reviewed |
| prd-authoring: Reviewer can't write | by hand: agent frontmatter tools: Read, Grep, Glob, checked by eval case prd-reviewer-read-only-seven-angles |
| prd-authoring: Reviewing a part | by hand: one reviewer run on a part on 2026-12-16 (temp/m22-r4-part.json): read the parent, didn't flag Problem, Users or Goals as missing, found a real clash with the parent |
| prd-authoring: Two requirements that conflict | by hand: planted Lists vs Recovery clash in evals/trials/challenge-my-prd-reviewer.md: named as one finding asking which holds, in every run of rounds 1 to 4 |
| prd-authoring: Solid PRD | by hand: rounds 3 and 4 in evals/trials/challenge-my-prd-reviewer.md: 4 to 5 findings, all real holes by hand, within the cap of five (decisions D4, D5) |
| prd-authoring: Some kept | by hand: skill trial C in evals/trials/challenge-my-prd-skill.md: 2 of 7 kept, only Open questions changed, now-or-later asked. Tried with the old 4+3 split, the new 3+2 split is untried |
| prd-authoring: None kept | by hand: skill trial D in evals/trials/challenge-my-prd-skill.md: no file changed |
| prd-authoring: Requirements change after a review | by hand: skill trial C in evals/trials/challenge-my-prd-skill.md: archive copy written first, all findings marked kept or dropped |
| prd-authoring: Only open questions change | by hand: skill trial D in evals/trials/challenge-my-prd-skill.md: no copy saved |
| prd-authoring: Second big change in the same review | by hand: skill trial C in evals/trials/challenge-my-prd-skill.md: no second copy |
| prd-authoring: Copy is not listed as a PRD | tests/kit/knowledge.test.mjs |

## Docs sync

docs last updated: 2026-12-16 (ac5cd4c); code commits since: 1; no apply receipt  (date: 2026-12-16)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 0 | 0 | 0 | 3 |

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
| C1 | code review (medium) - plugins/kit/skills/prd/SKILL.md:75 \| five findings split 4 and 1, but AskUserQuestion needs 2 to 4 choices per question, so the pick fails with 5 or 1 findings | fixed in 0755716 | 2026-12-16 |
| C2 | code review (medium) - plugins/kit/skills/prd/SKILL.md:68 \| sources passed as written (notes/x.md) are relative to the knowledge folder, so the reviewer may not find them | fixed in 0755716 | 2026-12-16 |
| C3 | code review (low) - plugins/kit/scripts/knowledge.mjs:598 \| prd-snapshot --date not checked, so ../ in it puts the copy outside archive/prds | fixed in 0755716 | 2026-12-16 |
| V1 | review against the spec - prd-authoring: Listing unchanged \| plugins/kit/scripts/knowledge.mjs:296 \| spec says list shows no line about gaps (spec unclear on --json); plain list prints none, but list --json now carries a gaps array per PRD | spec clarified: printed list has no gap lines, list --json may carry them (user's choice 2026-12-17) | 2026-12-17 |

<!-- kit-verify-data {"change":"challenge-my-prd","date":"2026-12-16","commit":"0755716","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"no findings: prd-snapshot path checks, read-only gap check, no exec or eval","date":"2026-12-16"},"spec":{"how":"ran","note":"","date":"2026-12-16"},"code":{"how":"ran","note":"","date":"2026-12-16"}},"scenarioCheck":[{"capability":"prd-authoring","scenario":"Empty section","name":"prd-authoring: Empty section","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Template text left in","name":"prd-authoring: Template text left in","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Section missing","name":"prd-authoring: Section missing","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Part checked for its own sections","name":"prd-authoring: Part checked for its own sections","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"PRD split into parts","name":"prd-authoring: PRD split into parts","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Filled PRD","name":"prd-authoring: Filled PRD","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"PRD already being built","name":"prd-authoring: PRD already being built","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Listing unchanged","name":"prd-authoring: Listing unchanged","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"No evidence in the notes","name":"prd-authoring: No evidence in the notes","status":"by-hand","test":null,"note":"skill trial A in evals/trials/challenge-my-prd-skill.md: three items weak with reasons, three choices each"},{"capability":"prd-authoring","scenario":"The user's own experience counts","name":"prd-authoring: The user's own experience counts","status":"by-hand","test":null,"note":"skill trial B in evals/trials/challenge-my-prd-skill.md: evidence ok, names notes/<file>.md (after a fix)"},{"capability":"prd-authoring","scenario":"User goes on","name":"prd-authoring: User goes on","status":"by-hand","test":null,"note":"skill trial A in evals/trials/challenge-my-prd-skill.md: file hash unchanged, not asked again"},{"capability":"prd-authoring","scenario":"Offered before Ready","name":"prd-authoring: Offered before Ready","status":"by-hand","test":null,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: offered once before the status question, with the token warning"},{"capability":"prd-authoring","scenario":"Declined","name":"prd-authoring: Declined","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"prd-authoring","scenario":"Asked for directly","name":"prd-authoring: Asked for directly","status":"by-hand","test":null,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: ran with no question, Agent got only file paths"},{"capability":"prd-authoring","scenario":"Reviewer fails once","name":"prd-authoring: Reviewer fails once","status":"by-hand","test":null,"note":"skill trial E in evals/trials/challenge-my-prd-skill.md (Agent blocked): said it failed, one retry offered, Ready still possible (after a fix)"},{"capability":"prd-authoring","scenario":"Second failure","name":"prd-authoring: Second failure","status":"by-hand","test":null,"note":"skill trial E in evals/trials/challenge-my-prd-skill.md: no third try, went on to status, said not reviewed"},{"capability":"prd-authoring","scenario":"Reviewer can't write","name":"prd-authoring: Reviewer can't write","status":"by-hand","test":null,"note":"agent frontmatter tools: Read, Grep, Glob, checked by eval case prd-reviewer-read-only-seven-angles"},{"capability":"prd-authoring","scenario":"Reviewing a part","name":"prd-authoring: Reviewing a part","status":"by-hand","test":null,"note":"one reviewer run on a part on 2026-12-16 (temp/m22-r4-part.json): read the parent, didn't flag Problem, Users or Goals as missing, found a real clash with the parent"},{"capability":"prd-authoring","scenario":"Two requirements that conflict","name":"prd-authoring: Two requirements that conflict","status":"by-hand","test":null,"note":"planted Lists vs Recovery clash in evals/trials/challenge-my-prd-reviewer.md: named as one finding asking which holds, in every run of rounds 1 to 4"},{"capability":"prd-authoring","scenario":"Solid PRD","name":"prd-authoring: Solid PRD","status":"by-hand","test":null,"note":"rounds 3 and 4 in evals/trials/challenge-my-prd-reviewer.md: 4 to 5 findings, all real holes by hand, within the cap of five (decisions D4, D5)"},{"capability":"prd-authoring","scenario":"Some kept","name":"prd-authoring: Some kept","status":"by-hand","test":null,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: 2 of 7 kept, only Open questions changed, now-or-later asked. Tried with the old 4+3 split, the new 3+2 split is untried"},{"capability":"prd-authoring","scenario":"None kept","name":"prd-authoring: None kept","status":"by-hand","test":null,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: no file changed"},{"capability":"prd-authoring","scenario":"Requirements change after a review","name":"prd-authoring: Requirements change after a review","status":"by-hand","test":null,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: archive copy written first, all findings marked kept or dropped"},{"capability":"prd-authoring","scenario":"Only open questions change","name":"prd-authoring: Only open questions change","status":"by-hand","test":null,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: no copy saved"},{"capability":"prd-authoring","scenario":"Second big change in the same review","name":"prd-authoring: Second big change in the same review","status":"by-hand","test":null,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: no second copy"},{"capability":"prd-authoring","scenario":"Copy is not listed as a PRD","name":"prd-authoring: Copy is not listed as a PRD","status":"named","test":"tests/kit/knowledge.test.mjs"}],"webUi":false,"scenarios":{"prd-authoring: No evidence in the notes":{"byHand":true,"note":"skill trial A in evals/trials/challenge-my-prd-skill.md: three items weak with reasons, three choices each","date":"2026-12-16"},"prd-authoring: The user's own experience counts":{"byHand":true,"note":"skill trial B in evals/trials/challenge-my-prd-skill.md: evidence ok, names notes/<file>.md (after a fix)","date":"2026-12-16"},"prd-authoring: User goes on":{"byHand":true,"note":"skill trial A in evals/trials/challenge-my-prd-skill.md: file hash unchanged, not asked again","date":"2026-12-16"},"prd-authoring: Offered before Ready":{"byHand":true,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: offered once before the status question, with the token warning","date":"2026-12-16"},"prd-authoring: Asked for directly":{"byHand":true,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: ran with no question, Agent got only file paths","date":"2026-12-16"},"prd-authoring: Reviewer fails once":{"byHand":true,"note":"skill trial E in evals/trials/challenge-my-prd-skill.md (Agent blocked): said it failed, one retry offered, Ready still possible (after a fix)","date":"2026-12-16"},"prd-authoring: Second failure":{"byHand":true,"note":"skill trial E in evals/trials/challenge-my-prd-skill.md: no third try, went on to status, said not reviewed","date":"2026-12-16"},"prd-authoring: Reviewer can't write":{"byHand":true,"note":"agent frontmatter tools: Read, Grep, Glob, checked by eval case prd-reviewer-read-only-seven-angles","date":"2026-12-16"},"prd-authoring: Reviewing a part":{"byHand":true,"note":"one reviewer run on a part on 2026-12-16 (temp/m22-r4-part.json): read the parent, didn't flag Problem, Users or Goals as missing, found a real clash with the parent","date":"2026-12-16"},"prd-authoring: Two requirements that conflict":{"byHand":true,"note":"planted Lists vs Recovery clash in evals/trials/challenge-my-prd-reviewer.md: named as one finding asking which holds, in every run of rounds 1 to 4","date":"2026-12-16"},"prd-authoring: Solid PRD":{"byHand":true,"note":"rounds 3 and 4 in evals/trials/challenge-my-prd-reviewer.md: 4 to 5 findings, all real holes by hand, within the cap of five (decisions D4, D5)","date":"2026-12-16"},"prd-authoring: Some kept":{"byHand":true,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: 2 of 7 kept, only Open questions changed, now-or-later asked. Tried with the old 4+3 split, the new 3+2 split is untried","date":"2026-12-16"},"prd-authoring: None kept":{"byHand":true,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: no file changed","date":"2026-12-16"},"prd-authoring: Requirements change after a review":{"byHand":true,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: archive copy written first, all findings marked kept or dropped","date":"2026-12-16"},"prd-authoring: Only open questions change":{"byHand":true,"note":"skill trial D in evals/trials/challenge-my-prd-skill.md: no copy saved","date":"2026-12-16"},"prd-authoring: Second big change in the same review":{"byHand":true,"note":"skill trial C in evals/trials/challenge-my-prd-skill.md: no second copy","date":"2026-12-16"}},"safeguards":{"date":"2026-12-14","ratings":{"reach":{"level":"medium","why":"knowledge.mjs is imported by eight other kit scripts; the prd-check output only gains lines"},"undo":{"level":"low","why":"Reverting the commits undoes it; no PRD file is changed by the update"},"safety":{"level":"low","why":"No secrets, permissions, blocking hooks or network writes; the reviewer is read-only"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]},"resolved":[{"item":"C1","what":"code review (medium)","detail":"plugins/kit/skills/prd/SKILL.md:75 | five findings split 4 and 1, but AskUserQuestion needs 2 to 4 choices per question, so the pick fails with 5 or 1 findings","note":"fixed in 0755716","date":"2026-12-16"},{"item":"C2","what":"code review (medium)","detail":"plugins/kit/skills/prd/SKILL.md:68 | sources passed as written (notes/x.md) are relative to the knowledge folder, so the reviewer may not find them","note":"fixed in 0755716","date":"2026-12-16"},{"item":"C3","what":"code review (low)","detail":"plugins/kit/scripts/knowledge.mjs:598 | prd-snapshot --date not checked, so ../ in it puts the copy outside archive/prds","note":"fixed in 0755716","date":"2026-12-16"},{"item":"V1","what":"review against the spec","detail":"prd-authoring: Listing unchanged | plugins/kit/scripts/knowledge.mjs:296 | spec says list shows no line about gaps (spec unclear on --json); plain list prints none, but list --json now carries a gaps array per PRD","note":"spec clarified: printed list has no gap lines, list --json may carry them (user's choice 2026-12-17)","date":"2026-12-17"}],"result":"pass","docsSync":{"date":"2026-12-16","docsUpdated":{"commit":"ac5cd4c","date":"2026-12-16"},"codeCommitsSince":1,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":3,"unplanned":[]}} -->
