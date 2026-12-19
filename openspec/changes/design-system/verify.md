# Verify: design-system

result: pass
date: 2026-12-19
commit: 7885199
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | substitute | /security-review only sees uncommitted changes and this build is committed. Reviewed the diff by hand: change names are checked by findChange, the walk skips symlinked folders, the linter runs only from the project's own node_modules (never npx), and lookup's term is limited to plain characters before the Windows shell. No findings. |
| code | ran |  |
| spec | ran |  |

## Safeguards

reach medium, undo low, safety low; chosen: scenario-check, worktree, spec-review

## Scenarios

36 scenario(s): 23 with a test, 7 checked by hand, 6 without a test

| Scenario | Checked by |
|---|---|
| build-readiness: UI change with a DESIGN.md | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): ready on a checklist colour change listed the colour picker, the menu and popover and the label bar with their files, and wrote them under Reuse |
| build-readiness: No UI files | no test |
| build-readiness: Component due to merge | tests/kit/design-system.test.mjs |
| build-readiness: Answers written | tests/kit/design-system.test.mjs |
| build-readiness: Near-copy accepted | tests/kit/design-system.test.mjs |
| build-readiness: No DESIGN.md | tests/kit/design-system.test.mjs |
| build-readiness: Declined | tests/kit/design-system.test.mjs |
| design-system: No DESIGN.md | tests/kit/design-system.test.mjs |
| design-system: DESIGN.md exists | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): with an existing DESIGN.md the first run recommended merge, and the merge kept the wording and added file lines |
| design-system: Not a web-ui project | tests/kit/design-system.test.mjs |
| design-system: Impeccable not installed | tests/kit/design-system.test.mjs |
| design-system: No app code changed | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the first run's commit in the copy touched only DESIGN.md, .impeccable/design.json and knowledge/loose-ends.md |
| design-system: Entry written | tests/kit/design-system.test.mjs |
| design-system: Entry too long | tests/kit/design-system.test.mjs |
| design-system: Entry without a file | tests/kit/design-system.test.mjs |
| design-system: File lines lost after a refresh | tests/kit/design-system.test.mjs |
| design-system: Shared props | tests/kit/design-system.test.mjs |
| design-system: Name alone | tests/kit/design-system.test.mjs |
| design-system: Answered group not asked again | tests/kit/design-system.test.mjs |
| design-system: Kept apart | tests/kit/design-system.test.mjs |
| design-system: Batch of groups | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the agent judged 14 candidate groups and asked about 3 in one message, each with a table and a recommendation |
| design-system: More than 10 groups | no test |
| design-system: No groups | no test |
| design-system: Merge to loose ends | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the three answers became loose ends L124 to L126, kind cleanup, tag design-system |
| design-system: Kept apart line | no test |
| design-system: Behaviour already in a spec | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): two behaviour passages were offered as pointers to their existing specs and moved only on a yes |
| design-system: Behaviour in no spec | no test |
| design-system: Missing token | by hand: Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): three colours named in the prose were offered as frontmatter tokens with their stylesheet values and added on a yes |
| design-system: Deleted file | tests/kit/design-system.test.mjs |
| design-system: Linter noise ignored | tests/kit/design-system.test.mjs |
| quality-gates: New near-copy | tests/kit/design-system.test.mjs |
| quality-gates: Stale reference | tests/kit/design-system.test.mjs |
| quality-gates: UI review dropped | tests/kit/verify.test.mjs |
| quality-gates: No DESIGN.md | tests/kit/design-system.test.mjs |
| quality-gates: Copy outside the change | no test |
| quality-gates: Never blocks | tests/kit/verify.test.mjs |

## Docs sync

docs last updated: 2026-12-19 (7885199); code commits since: 0; no apply receipt  (date: 2026-12-19)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 3 | 3 | 0 | 1 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

| Id | Item | Detail |
|---|---|---|
| N:build-readiness: No UI files | scenario without a test | build-readiness: No UI files |
| N:design-system: More than 10 groups | scenario without a test | design-system: More than 10 groups |
| N:design-system: No groups | scenario without a test | design-system: No groups |
| N:design-system: Kept apart line | scenario without a test | design-system: Kept apart line |
| N:design-system: Behaviour in no spec | scenario without a test | design-system: Behaviour in no spec |
| N:quality-gates: Copy outside the change | scenario without a test | quality-gates: Copy outside the change |

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| V1 | review against the spec - design-system: Kept apart \| design-system.mjs shortlist \| spec says kept-apart pairs are left out; the arrow-key group could still hold a kept-apart pair when a third file handles arrow keys | fixed in 7885199 | 2026-12-19 |
| V2 | review against the spec - design-system: More than 10 groups \| design-system.mjs shortlist \| spec says leftover groups come next run; answered same-thing or variant groups came back every run | fixed in 7885199 | 2026-12-19 |
| V3 | review against the spec - design-system: Entry written \| design-system.mjs componentsIn \| spec says the list covers reusable components; export lists (shadcn style) were missed and typed forwardRef gave no props | fixed in 7885199 | 2026-12-19 |
| V4 | review against the spec - design-system: Stale file references \| design-system.mjs check \| spec says the linter's broken-ref findings are used; its output format was unverified (now checked against its docs, JSON is the default) | fixed in 7885199 | 2026-12-19 |
| V5 | review against the spec - build-readiness: Component due to merge \| design-system.mjs merges \| spec says ready names the planned merge; a loose end naming files as @src/... never matched | fixed in 7885199 | 2026-12-19 |
| V6 | review against the spec - design-system: Near-copy shortlist \| spec.md \| spec listed the same imports as a signal; design D2 and the code say imports alone never link | fixed in 7885199 | 2026-12-19 |
| C1 | code review (medium) - verify.mjs:235 and :538: two characters garbled by a wrong-encoding save | fixed in 7885199 | 2026-12-19 |
| C2 | code review (medium) - ready SKILL.md step 3b: reuse-state threw when the change had no design.md yet, which stopped ready | fixed in 7885199 | 2026-12-19 |
| C3 | code review (medium) - design-system.mjs imports(): a relative import matched every file with that name in the project, hiding real near-copies | fixed in 7885199 | 2026-12-19 |
| C4 | code review (medium) - design-system.mjs check: npm packages in code spans (@radix-ui/react-popover) counted as stale file references | fixed in 7885199 | 2026-12-19 |
| C5 | code review (medium) - design-system.mjs shortlist: the arrow-key group could hold a kept-apart pair | fixed in 7885199 | 2026-12-19 |
| C6 | code review (medium) - design-system.mjs componentsIn: typed forwardRef or memo gave no props | fixed in 7885199 | 2026-12-19 |
| C7 | code review (medium) - design-system.mjs merges: a leading @ on a path in the loose end never matched | fixed in 7885199 | 2026-12-19 |

<!-- kit-verify-data {"change":"design-system","date":"2026-12-19","commit":"7885199","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[{"id":"N:build-readiness: No UI files","level":"ADVISORY","what":"scenario without a test","detail":"build-readiness: No UI files","source":"scenarios"},{"id":"N:design-system: More than 10 groups","level":"ADVISORY","what":"scenario without a test","detail":"design-system: More than 10 groups","source":"scenarios"},{"id":"N:design-system: No groups","level":"ADVISORY","what":"scenario without a test","detail":"design-system: No groups","source":"scenarios"},{"id":"N:design-system: Kept apart line","level":"ADVISORY","what":"scenario without a test","detail":"design-system: Kept apart line","source":"scenarios"},{"id":"N:design-system: Behaviour in no spec","level":"ADVISORY","what":"scenario without a test","detail":"design-system: Behaviour in no spec","source":"scenarios"},{"id":"N:quality-gates: Copy outside the change","level":"ADVISORY","what":"scenario without a test","detail":"quality-gates: Copy outside the change","source":"scenarios"}],"overrides":[],"reviews":{"security":{"how":"substitute","note":"/security-review only sees uncommitted changes and this build is committed. Reviewed the diff by hand: change names are checked by findChange, the walk skips symlinked folders, the linter runs only from the project's own node_modules (never npx), and lookup's term is limited to plain characters before the Windows shell. No findings.","date":"2026-12-19"},"spec":{"how":"ran","note":"","date":"2026-12-19"},"code":{"how":"ran","note":"","date":"2026-12-19"}},"scenarioCheck":[{"capability":"build-readiness","scenario":"UI change with a DESIGN.md","name":"build-readiness: UI change with a DESIGN.md","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): ready on a checklist colour change listed the colour picker, the menu and popover and the label bar with their files, and wrote them under Reuse"},{"capability":"build-readiness","scenario":"No UI files","name":"build-readiness: No UI files","status":"missing","test":null},{"capability":"build-readiness","scenario":"Component due to merge","name":"build-readiness: Component due to merge","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"build-readiness","scenario":"Answers written","name":"build-readiness: Answers written","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"build-readiness","scenario":"Near-copy accepted","name":"build-readiness: Near-copy accepted","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"build-readiness","scenario":"No DESIGN.md","name":"build-readiness: No DESIGN.md","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"build-readiness","scenario":"Declined","name":"build-readiness: Declined","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"No DESIGN.md","name":"design-system: No DESIGN.md","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"DESIGN.md exists","name":"design-system: DESIGN.md exists","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): with an existing DESIGN.md the first run recommended merge, and the merge kept the wording and added file lines"},{"capability":"design-system","scenario":"Not a web-ui project","name":"design-system: Not a web-ui project","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Impeccable not installed","name":"design-system: Impeccable not installed","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"No app code changed","name":"design-system: No app code changed","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the first run's commit in the copy touched only DESIGN.md, .impeccable/design.json and knowledge/loose-ends.md"},{"capability":"design-system","scenario":"Entry written","name":"design-system: Entry written","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Entry too long","name":"design-system: Entry too long","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Entry without a file","name":"design-system: Entry without a file","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"File lines lost after a refresh","name":"design-system: File lines lost after a refresh","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Shared props","name":"design-system: Shared props","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Name alone","name":"design-system: Name alone","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Answered group not asked again","name":"design-system: Answered group not asked again","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Kept apart","name":"design-system: Kept apart","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Batch of groups","name":"design-system: Batch of groups","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the agent judged 14 candidate groups and asked about 3 in one message, each with a table and a recommendation"},{"capability":"design-system","scenario":"More than 10 groups","name":"design-system: More than 10 groups","status":"missing","test":null},{"capability":"design-system","scenario":"No groups","name":"design-system: No groups","status":"missing","test":null},{"capability":"design-system","scenario":"Merge to loose ends","name":"design-system: Merge to loose ends","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the three answers became loose ends L124 to L126, kind cleanup, tag design-system"},{"capability":"design-system","scenario":"Kept apart line","name":"design-system: Kept apart line","status":"missing","test":null},{"capability":"design-system","scenario":"Behaviour already in a spec","name":"design-system: Behaviour already in a spec","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): two behaviour passages were offered as pointers to their existing specs and moved only on a yes"},{"capability":"design-system","scenario":"Behaviour in no spec","name":"design-system: Behaviour in no spec","status":"missing","test":null},{"capability":"design-system","scenario":"Missing token","name":"design-system: Missing token","status":"by-hand","test":null,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): three colours named in the prose were offered as frontmatter tokens with their stylesheet values and added on a yes"},{"capability":"design-system","scenario":"Deleted file","name":"design-system: Deleted file","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"design-system","scenario":"Linter noise ignored","name":"design-system: Linter noise ignored","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"New near-copy","name":"quality-gates: New near-copy","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"Stale reference","name":"quality-gates: Stale reference","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"UI review dropped","name":"quality-gates: UI review dropped","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"No DESIGN.md","name":"quality-gates: No DESIGN.md","status":"named","test":"tests/kit/design-system.test.mjs"},{"capability":"quality-gates","scenario":"Copy outside the change","name":"quality-gates: Copy outside the change","status":"missing","test":null},{"capability":"quality-gates","scenario":"Never blocks","name":"quality-gates: Never blocks","status":"named","test":"tests/kit/verify.test.mjs"}],"webUi":false,"safeguards":{"date":"2026-12-19","ratings":{"reach":{"level":"medium","why":"Three specs change (new design-system, build-readiness, quality-gates) and the ready and verify skills every project uses"},"undo":{"level":"low","why":"Everything is in the repo. The trial writes only to the throwaway Acme copy in ../temp"},"safety":{"level":"low","why":"No secrets, permissions, blocking hooks, user data or network writes. The linter is never downloaded"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]},"result":"pass","scenarios":{"design-system: DESIGN.md exists":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): with an existing DESIGN.md the first run recommended merge, and the merge kept the wording and added file lines","date":"2026-12-19"},"design-system: No app code changed":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the first run's commit in the copy touched only DESIGN.md, .impeccable/design.json and knowledge/loose-ends.md","date":"2026-12-19"},"design-system: Batch of groups":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the agent judged 14 candidate groups and asked about 3 in one message, each with a table and a recommendation","date":"2026-12-19"},"design-system: Merge to loose ends":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): the three answers became loose ends L124 to L126, kind cleanup, tag design-system","date":"2026-12-19"},"design-system: Behaviour already in a spec":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): two behaviour passages were offered as pointers to their existing specs and moved only on a yes","date":"2026-12-19"},"design-system: Missing token":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): three colours named in the prose were offered as frontmatter tokens with their stylesheet values and added on a yes","date":"2026-12-19"},"build-readiness: UI change with a DESIGN.md":{"byHand":true,"note":"Token trial on the Acme copy, 2026-12-19 (evals/trials/design-system-trial.md): ready on a checklist colour change listed the colour picker, the menu and popover and the label bar with their files, and wrote them under Reuse","date":"2026-12-19"}},"resolved":[{"item":"V1","what":"review against the spec","detail":"design-system: Kept apart | design-system.mjs shortlist | spec says kept-apart pairs are left out; the arrow-key group could still hold a kept-apart pair when a third file handles arrow keys","note":"fixed in 7885199","date":"2026-12-19"},{"item":"V2","what":"review against the spec","detail":"design-system: More than 10 groups | design-system.mjs shortlist | spec says leftover groups come next run; answered same-thing or variant groups came back every run","note":"fixed in 7885199","date":"2026-12-19"},{"item":"V3","what":"review against the spec","detail":"design-system: Entry written | design-system.mjs componentsIn | spec says the list covers reusable components; export lists (shadcn style) were missed and typed forwardRef gave no props","note":"fixed in 7885199","date":"2026-12-19"},{"item":"V4","what":"review against the spec","detail":"design-system: Stale file references | design-system.mjs check | spec says the linter's broken-ref findings are used; its output format was unverified (now checked against its docs, JSON is the default)","note":"fixed in 7885199","date":"2026-12-19"},{"item":"V5","what":"review against the spec","detail":"build-readiness: Component due to merge | design-system.mjs merges | spec says ready names the planned merge; a loose end naming files as @src/... never matched","note":"fixed in 7885199","date":"2026-12-19"},{"item":"V6","what":"review against the spec","detail":"design-system: Near-copy shortlist | spec.md | spec listed the same imports as a signal; design D2 and the code say imports alone never link","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C1","what":"code review (medium)","detail":"verify.mjs:235 and :538: two characters garbled by a wrong-encoding save","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C2","what":"code review (medium)","detail":"ready SKILL.md step 3b: reuse-state threw when the change had no design.md yet, which stopped ready","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C3","what":"code review (medium)","detail":"design-system.mjs imports(): a relative import matched every file with that name in the project, hiding real near-copies","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C4","what":"code review (medium)","detail":"design-system.mjs check: npm packages in code spans (@radix-ui/react-popover) counted as stale file references","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C5","what":"code review (medium)","detail":"design-system.mjs shortlist: the arrow-key group could hold a kept-apart pair","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C6","what":"code review (medium)","detail":"design-system.mjs componentsIn: typed forwardRef or memo gave no props","note":"fixed in 7885199","date":"2026-12-19"},{"item":"C7","what":"code review (medium)","detail":"design-system.mjs merges: a leading @ on a path in the loose end never matched","note":"fixed in 7885199","date":"2026-12-19"}],"docsSync":{"date":"2026-12-19","docsUpdated":{"commit":"7885199","date":"2026-12-19"},"codeCommitsSince":0,"receipt":false,"proposed":3,"written":3,"declined":0,"leftOut":1,"unplanned":[]}} -->
