# Verify: mockups-while-planning

result: pass
date: 2026-12-18
commit: 83d05d3
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | text-only change (one routing rule, one skill line, a test, an eval case): diff reviewed by hand, no findings. The mockup holds no secrets and stays inside the git folder |
| code | substitute | small text-only diff reviewed by hand together with the review against the spec |
| spec | ran |  |

## Safeguards

reach medium, undo low, safety low; chosen: scenario-check, worktree, spec-review

## Scenarios

4 scenario(s): 3 with a test, 1 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| skill-routing: Layout hard to picture | tests/kit/lanes.test.mjs |
| skill-routing: User asks to see it | tests/kit/lanes.test.mjs |
| skill-routing: Nothing left behind | by hand: trial 2026-12-18 in ../temp: git status empty after the mockup (evals/trials/mockups-while-planning.md) |
| skill-routing: No layout to picture | tests/kit/lanes.test.mjs |

## Docs sync

docs last updated: 2026-12-18 (83d05d3); code commits since: 0; no apply receipt  (date: 2026-12-18)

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
| V1 | review against the spec - skill-routing: Mockups while planning \| lanes.mjs \| design D2 says scratch folder outside git; the rule had no fallback | fixed in 83d05d3 | 2026-12-18 |
| V2 | review against the spec - skill-routing: Mockups while planning \| lanes.mjs \| literal .git/kit-mockup.html can't be written in a worktree, where .git is a file | fixed in 83d05d3 | 2026-12-18 |
| X1 | edge-case probe - Linux desktop \| the page opens with xdg-open | fixed in 83d05d3 | 2026-12-18 |
| X2 | edge-case probe - say no, then the same layout question comes up again \| no second offer, a mockup only if the user asks | checked: the rule says offer once, and make it on a yes or when the user asks | 2026-12-18 |

<!-- kit-verify-data {"change":"mockups-while-planning","date":"2026-12-18","commit":"83d05d3","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"spec":{"how":"ran","note":"","date":"2026-12-18"},"security":{"how":"substitute","note":"text-only change (one routing rule, one skill line, a test, an eval case): diff reviewed by hand, no findings. The mockup holds no secrets and stays inside the git folder","date":"2026-12-18"},"code":{"how":"substitute","note":"small text-only diff reviewed by hand together with the review against the spec","date":"2026-12-18"}},"scenarioCheck":[{"capability":"skill-routing","scenario":"Layout hard to picture","name":"skill-routing: Layout hard to picture","status":"named","test":"tests/kit/lanes.test.mjs"},{"capability":"skill-routing","scenario":"User asks to see it","name":"skill-routing: User asks to see it","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""},{"capability":"skill-routing","scenario":"Nothing left behind","name":"skill-routing: Nothing left behind","status":"by-hand","test":null,"note":"trial 2026-12-18 in ../temp: git status empty after the mockup (evals/trials/mockups-while-planning.md)"},{"capability":"skill-routing","scenario":"No layout to picture","name":"skill-routing: No layout to picture","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""}],"webUi":false,"scenarios":{"skill-routing: User asks to see it":{"test":"tests/kit/lanes.test.mjs","date":"2026-12-18"},"skill-routing: No layout to picture":{"test":"tests/kit/lanes.test.mjs","date":"2026-12-18"},"skill-routing: Nothing left behind":{"byHand":true,"note":"trial 2026-12-18 in ../temp: git status empty after the mockup (evals/trials/mockups-while-planning.md)","date":"2026-12-18"}},"safeguards":{"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"The routing block in lanes.mjs is copied into every project's CLAUDE.md on re-sync."},"undo":{"level":"low","why":"Reverting the commits undoes it; projects get it only on re-sync."},"safety":{"level":"low","why":"Guidance only: no secrets, permissions or user data. The mockup stays inside .git."}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]},"resolved":[{"item":"V1","what":"review against the spec","detail":"skill-routing: Mockups while planning | lanes.mjs | design D2 says scratch folder outside git; the rule had no fallback","note":"fixed in 83d05d3","date":"2026-12-18"},{"item":"V2","what":"review against the spec","detail":"skill-routing: Mockups while planning | lanes.mjs | literal .git/kit-mockup.html can't be written in a worktree, where .git is a file","note":"fixed in 83d05d3","date":"2026-12-18"},{"item":"X1","what":"edge-case probe","detail":"Linux desktop | the page opens with xdg-open","note":"fixed in 83d05d3","date":"2026-12-18"},{"item":"X2","what":"edge-case probe","detail":"say no, then the same layout question comes up again | no second offer, a mockup only if the user asks","note":"checked: the rule says offer once, and make it on a yes or when the user asks","date":"2026-12-18"}],"result":"pass","docsSync":{"date":"2026-12-18","docsUpdated":{"commit":"83d05d3","date":"2026-12-18"},"codeCommitsSince":0,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":0,"unplanned":[]}} -->
