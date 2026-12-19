# Verify: project-health-check

result: pass
date: 2026-12-19
commit: eef788c
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | the built-in /security-review runs on the branch diff; run as one read-only agent with its full instructions and false-positive rules, no finding at confidence 8+ |
| code | ran |  |
| spec | ran |  |

## Safeguards

reach medium, undo low, safety low; chosen: scenario-check, worktree, spec-review

## Scenarios

37 scenario(s): 34 with a test, 3 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| project-health: First run | tests/kit/health.test.mjs |
| project-health: Not a git repository | tests/kit/health.test.mjs |
| project-health: Same day again | tests/kit/health.test.mjs |
| project-health: Project without npm or limits | tests/kit/health.test.mjs |
| project-health: Tests reused from verify | tests/kit/health.test.mjs |
| project-health: Audit turned off | tests/kit/health.test.mjs |
| project-health: Failing tests | tests/kit/health.test.mjs |
| project-health: Limits set | tests/kit/health.test.mjs |
| project-health: No tags and short history | tests/kit/health.test.mjs |
| project-health: Same files are not enough | tests/kit/health.test.mjs |
| project-health: Lines rewritten | tests/kit/health.test.mjs |
| project-health: Decisions that keep changing | tests/kit/health.test.mjs |
| project-health: Ranking | tests/kit/health.test.mjs |
| project-health: Time to refactor | tests/kit/health.test.mjs |
| project-health: Two runs, one commit | tests/kit/health.test.mjs |
| project-health: Declined | tests/kit/knowledge.test.mjs |
| project-health: Large app | tests/kit/health.test.mjs |
| project-health: Claimed bug that doesn't hold | by hand: SKILL.md step 5 drops a bug claim not seen in the code and counts it; the page prints the count (health.mjs render). Done for real in the 5.1 trial: 6 claims checked in the code before reporting. Eval case bugs-checked is pending scoring |
| project-health: Re-run | tests/kit/health.test.mjs |
| project-health: Better and worse | tests/kit/health.test.mjs |
| project-health: Default | tests/kit/close.test.mjs |
| project-health: Committed | tests/kit/docs.test.mjs |
| project-health: Offered once | by hand: SKILL.md step 8 offers the What's next list once and adds only picked items. Not yet seen in a live run; eval case loose-ends-once is pending scoring |
| project-health: Old page | tests/kit/next.test.mjs |
| project-health: Never run | tests/kit/next.test.mjs |
| project-starter: Re-sync with nothing to install | by hand: unchanged by this change; start SKILL.md step 4 asks about tools only when the plan shows INSTALL or UPDATE lines |
| project-starter: Taking a kit update without installs | tests/kit/tool-versions.test.mjs |
| project-starter: Saved settings kept | tests/kit/start-plan.test.mjs |
| quality-gates: Archive skill moves the folder | tests/kit/hooks.test.mjs |
| quality-gates: Archive skill stopped before syncing specs | tests/kit/hooks.test.mjs |
| quality-gates: Move after a cd, or over several lines | tests/kit/hooks.test.mjs |
| quality-gates: Separate commands | tests/kit/hooks.test.mjs |
| quality-gates: Other moves | tests/kit/hooks.test.mjs |
| quality-gates: Archive by git mv | tests/kit/hooks.test.mjs |
| quality-gates: New module without a test | tests/kit/verify.test.mjs |
| quality-gates: One changed test covers only what it names | tests/kit/verify.test.mjs |
| skill-routing: Release asked | tests/kit/lanes.test.mjs |

## Docs sync

docs last updated: 2026-12-19 (9cfb577); code commits since: 4; no apply receipt  (date: 2026-12-19)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 10 | 10 | 0 | 1 |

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
| S1 | security review (low) - health.mjs healthDir uses the unclamped knowledge folder: a cloned kit.json with knowledge_dir '../x' makes /kit:health write its page outside the project (low: the repo's own npm test already runs) | fixed in 1126b77, with a test | 2026-12-19 |
| V2 | review against the spec - project-health: Trends from git \| health.mjs baseline \| a tag on HEAD with no older differing tag falls back to 90 days and the page says '(no tags)'; spec says the page names the baseline | fixed in 1126b77, with a test | 2026-12-19 |
| V3 | review against the spec - project-health: Measured part is repeatable \| health.mjs cameBack \| at the 60 s limit a partial count is shown, so two runs can differ; design says 'not measured (too slow)' | fixed in 1126b77, with a test | 2026-12-19 |
| V5 | review against the spec - project-health: Committed \| health.mjs writePage \| pages set to commit by hand in kit.json leave the old ignore block in .gitignore | fixed in 1126b77, with a test | 2026-12-19 |
| V7 | review against the spec - project-health: Audit turned off \| health.mjs lights \| with audit off and no lockfile the light says 'no package-lock.json' instead of 'turned off' | fixed in 1126b77, with a test | 2026-12-19 |
| X1 | edge-case probe - run on a day that already has a page named <date>-<suffix>.md \| expect that page replaced, not a second page for the day | fixed in 1126b77, with a test | 2026-12-19 |
| X2 | edge-case probe - knowledge_dir outside the project (../notes) \| expect the page and its .gitignore line to agree | fixed in 1126b77, with a test | 2026-12-19 |
| X3 | edge-case probe - one tag on HEAD, over 90 days of history \| expect the page to name the tag | fixed in 1126b77, with a test | 2026-12-19 |
| X5 | edge-case probe - measure twice on a big repo where blame nears 60 s \| expect the same came-back result both times | fixed in 1126b77, with a test | 2026-12-19 |
| C1 | code review (medium) - health.mjs settings/setVisibility (and report.mjs) wrote over a BOM or broken kit.json, losing every saved setting | fixed in 1126b77, with a test | 2026-12-19 |
| C2 | code review (medium) - health.mjs npm audit light read stdout+stderr as one JSON, so an npm notice made it 'gave no answer' | fixed in 1126b77, with a test | 2026-12-19 |
| C3 | code review (medium) - health.mjs came back could check a commit that never held the change (merged after the window), counting all its lines rewritten | fixed in 1126b77, with a test | 2026-12-19 |
| C4 | code review (medium) - verify.mjs docsScan lost its base fallback on a branch already merged into main (not named main) | fixed in 1126b77, with a test | 2026-12-19 |
| C5 | code review (medium) - verify.mjs on main the base was the change's first commit itself, so files committed with it were missed | fixed in 1126b77, with a test | 2026-12-19 |
| C6 | code review (medium) - knowledge.mjs knowledgeRel and knowledgeDir disagreed for knowledge_dir '.' or outside the project | fixed in 1126b77, with a test | 2026-12-19 |
| C7 | code review (medium) - health.mjs checkFiles missed hook scripts named with ${CLAUDE_PLUGIN_ROOT} outside hooks/ | fixed in 1126b77, with a test | 2026-12-19 |
| X4 | edge-case probe - newest passing verify has tests without seconds and test_budget_seconds set \| expect the budget light 'not set' with a reason | already held (budget shows 'not set: no test time measured'); test added in 1126b77 | 2026-12-19 |
| V1 | review against the spec - project-health: Large app \| health.mjs reviewPlan \| spec says four agents for four areas; code adds a 'the rest' agent, so 5 | kept by the user at verify; spec and design updated in the docs sync | 2026-12-19 |
| V4 | review against the spec - project-health: Hotspots \| health.mjs hotspots \| test files are left out of the ranking, design D4 says they count and are marked | kept by the user at verify; spec and design updated in the docs sync | 2026-12-19 |
| V6 | review against the spec - project-health: First run \| spec \| the scenario says git status shows no other file, but the Default scenario and D8 write .gitignore and kit.json | kept by the user at verify; spec and design updated in the docs sync | 2026-12-19 |

<!-- kit-verify-data {"change":"project-health-check","date":"2026-12-19","commit":"eef788c","code":"730d186b03238159a3442b797eb6fdab995d5998","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":311}],"items":[],"overrides":[],"reviews":{"security":{"how":"substitute","note":"the built-in /security-review runs on the branch diff; run as one read-only agent with its full instructions and false-positive rules, no finding at confidence 8+","date":"2026-12-19"},"spec":{"how":"ran","note":"","date":"2026-12-19"},"code":{"how":"ran","note":"","date":"2026-12-19"}},"scenarioCheck":[{"capability":"project-health","scenario":"First run","name":"project-health: First run","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Not a git repository","name":"project-health: Not a git repository","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Same day again","name":"project-health: Same day again","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Project without npm or limits","name":"project-health: Project without npm or limits","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Tests reused from verify","name":"project-health: Tests reused from verify","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Audit turned off","name":"project-health: Audit turned off","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Failing tests","name":"project-health: Failing tests","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Limits set","name":"project-health: Limits set","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"No tags and short history","name":"project-health: No tags and short history","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Same files are not enough","name":"project-health: Same files are not enough","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Lines rewritten","name":"project-health: Lines rewritten","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Decisions that keep changing","name":"project-health: Decisions that keep changing","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Ranking","name":"project-health: Ranking","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Time to refactor","name":"project-health: Time to refactor","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Two runs, one commit","name":"project-health: Two runs, one commit","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Declined","name":"project-health: Declined","status":"named","test":"tests/kit/knowledge.test.mjs"},{"capability":"project-health","scenario":"Large app","name":"project-health: Large app","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Claimed bug that doesn't hold","name":"project-health: Claimed bug that doesn't hold","status":"by-hand","test":null,"note":"SKILL.md step 5 drops a bug claim not seen in the code and counts it; the page prints the count (health.mjs render). Done for real in the 5.1 trial: 6 claims checked in the code before reporting. Eval case bugs-checked is pending scoring"},{"capability":"project-health","scenario":"Re-run","name":"project-health: Re-run","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Better and worse","name":"project-health: Better and worse","status":"named","test":"tests/kit/health.test.mjs"},{"capability":"project-health","scenario":"Default","name":"project-health: Default","status":"named","test":"tests/kit/close.test.mjs"},{"capability":"project-health","scenario":"Committed","name":"project-health: Committed","status":"named","test":"tests/kit/docs.test.mjs"},{"capability":"project-health","scenario":"Offered once","name":"project-health: Offered once","status":"by-hand","test":null,"note":"SKILL.md step 8 offers the What's next list once and adds only picked items. Not yet seen in a live run; eval case loose-ends-once is pending scoring"},{"capability":"project-health","scenario":"Old page","name":"project-health: Old page","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"project-health","scenario":"Never run","name":"project-health: Never run","status":"named","test":"tests/kit/next.test.mjs"},{"capability":"project-starter","scenario":"Re-sync with nothing to install","name":"project-starter: Re-sync with nothing to install","status":"by-hand","test":null,"note":"unchanged by this change; start SKILL.md step 4 asks about tools only when the plan shows INSTALL or UPDATE lines"},{"capability":"project-starter","scenario":"Taking a kit update without installs","name":"project-starter: Taking a kit update without installs","status":"recorded","test":"tests/kit/tool-versions.test.mjs","note":""},{"capability":"project-starter","scenario":"Saved settings kept","name":"project-starter: Saved settings kept","status":"recorded","test":"tests/kit/start-plan.test.mjs","note":""},{"capability":"quality-gates","scenario":"Archive skill moves the folder","name":"quality-gates: Archive skill moves the folder","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Archive skill stopped before syncing specs","name":"quality-gates: Archive skill stopped before syncing specs","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Move after a cd, or over several lines","name":"quality-gates: Move after a cd, or over several lines","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Separate commands","name":"quality-gates: Separate commands","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Other moves","name":"quality-gates: Other moves","status":"recorded","test":"tests/kit/hooks.test.mjs","note":""},{"capability":"quality-gates","scenario":"Archive by git mv","name":"quality-gates: Archive by git mv","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"New module without a test","name":"quality-gates: New module without a test","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"quality-gates","scenario":"One changed test covers only what it names","name":"quality-gates: One changed test covers only what it names","status":"recorded","test":"tests/kit/verify.test.mjs","note":""},{"capability":"skill-routing","scenario":"Release asked","name":"skill-routing: Release asked","status":"named","test":"tests/kit/lanes.test.mjs"}],"webUi":false,"safeguards":{"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"Two specs (project-health new, skill-routing) and shared modules: next.mjs (every /kit:next answer) and lanes.mjs (the routing block written into each project's CLAUDE.md, additive)"},"undo":{"level":"low","why":"Reverting the commits removes it; at run time it writes only the page, .gitignore and .claude/kit.json, like reports"},"safety":{"level":"low","why":"No secrets, permissions or blocking hooks; runs the project's tests and npm audit (dependency list to npm, approved as on by default)"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]},"result":"pass","resolved":[{"item":"S1","what":"security review (low)","detail":"health.mjs healthDir uses the unclamped knowledge folder: a cloned kit.json with knowledge_dir '../x' makes /kit:health write its page outside the project (low: the repo's own npm test already runs)","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"V2","what":"review against the spec","detail":"project-health: Trends from git | health.mjs baseline | a tag on HEAD with no older differing tag falls back to 90 days and the page says '(no tags)'; spec says the page names the baseline","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"V3","what":"review against the spec","detail":"project-health: Measured part is repeatable | health.mjs cameBack | at the 60 s limit a partial count is shown, so two runs can differ; design says 'not measured (too slow)'","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"V5","what":"review against the spec","detail":"project-health: Committed | health.mjs writePage | pages set to commit by hand in kit.json leave the old ignore block in .gitignore","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"V7","what":"review against the spec","detail":"project-health: Audit turned off | health.mjs lights | with audit off and no lockfile the light says 'no package-lock.json' instead of 'turned off'","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"X1","what":"edge-case probe","detail":"run on a day that already has a page named <date>-<suffix>.md | expect that page replaced, not a second page for the day","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"X2","what":"edge-case probe","detail":"knowledge_dir outside the project (../notes) | expect the page and its .gitignore line to agree","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"X3","what":"edge-case probe","detail":"one tag on HEAD, over 90 days of history | expect the page to name the tag","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"X5","what":"edge-case probe","detail":"measure twice on a big repo where blame nears 60 s | expect the same came-back result both times","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C1","what":"code review (medium)","detail":"health.mjs settings/setVisibility (and report.mjs) wrote over a BOM or broken kit.json, losing every saved setting","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C2","what":"code review (medium)","detail":"health.mjs npm audit light read stdout+stderr as one JSON, so an npm notice made it 'gave no answer'","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C3","what":"code review (medium)","detail":"health.mjs came back could check a commit that never held the change (merged after the window), counting all its lines rewritten","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C4","what":"code review (medium)","detail":"verify.mjs docsScan lost its base fallback on a branch already merged into main (not named main)","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C5","what":"code review (medium)","detail":"verify.mjs on main the base was the change's first commit itself, so files committed with it were missed","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C6","what":"code review (medium)","detail":"knowledge.mjs knowledgeRel and knowledgeDir disagreed for knowledge_dir '.' or outside the project","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"C7","what":"code review (medium)","detail":"health.mjs checkFiles missed hook scripts named with ${CLAUDE_PLUGIN_ROOT} outside hooks/","note":"fixed in 1126b77, with a test","date":"2026-12-19"},{"item":"X4","what":"edge-case probe","detail":"newest passing verify has tests without seconds and test_budget_seconds set | expect the budget light 'not set' with a reason","note":"already held (budget shows 'not set: no test time measured'); test added in 1126b77","date":"2026-12-19"},{"item":"V1","what":"review against the spec","detail":"project-health: Large app | health.mjs reviewPlan | spec says four agents for four areas; code adds a 'the rest' agent, so 5","note":"kept by the user at verify; spec and design updated in the docs sync","date":"2026-12-19"},{"item":"V4","what":"review against the spec","detail":"project-health: Hotspots | health.mjs hotspots | test files are left out of the ranking, design D4 says they count and are marked","note":"kept by the user at verify; spec and design updated in the docs sync","date":"2026-12-19"},{"item":"V6","what":"review against the spec","detail":"project-health: First run | spec | the scenario says git status shows no other file, but the Default scenario and D8 write .gitignore and kit.json","note":"kept by the user at verify; spec and design updated in the docs sync","date":"2026-12-19"}],"scenarios":{"project-health: Claimed bug that doesn't hold":{"byHand":true,"note":"SKILL.md step 5 drops a bug claim not seen in the code and counts it; the page prints the count (health.mjs render). Done for real in the 5.1 trial: 6 claims checked in the code before reporting. Eval case bugs-checked is pending scoring","date":"2026-12-19"},"project-health: Offered once":{"byHand":true,"note":"SKILL.md step 8 offers the What's next list once and adds only picked items. Not yet seen in a live run; eval case loose-ends-once is pending scoring","date":"2026-12-19"},"quality-gates: Archive skill moves the folder":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-19"},"quality-gates: Archive skill stopped before syncing specs":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-19"},"quality-gates: Move after a cd, or over several lines":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-19"},"quality-gates: Other moves":{"test":"tests/kit/hooks.test.mjs","date":"2026-12-19"},"project-starter: Saved settings kept":{"test":"tests/kit/start-plan.test.mjs","date":"2026-12-19"},"project-starter: Taking a kit update without installs":{"test":"tests/kit/tool-versions.test.mjs","date":"2026-12-19"},"project-starter: Re-sync with nothing to install":{"byHand":true,"note":"unchanged by this change; start SKILL.md step 4 asks about tools only when the plan shows INSTALL or UPDATE lines","date":"2026-12-19"},"quality-gates: New module without a test":{"test":"tests/kit/verify.test.mjs","date":"2026-12-19"},"quality-gates: One changed test covers only what it names":{"test":"tests/kit/verify.test.mjs","date":"2026-12-19"}},"docsSync":{"date":"2026-12-19","docsUpdated":{"commit":"9cfb577","date":"2026-12-19"},"codeCommitsSince":4,"receipt":false,"proposed":10,"written":10,"declined":0,"leftOut":1,"unplanned":[]}} -->
