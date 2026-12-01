# Verify: github-issue-fixes

result: pass
date: 2026-11-29
commit: 0ddcc45
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran | built-in prompt run by a subagent, scoped to 38d8fd1..HEAD (the built-in diffs the whole branch from main, incl. the already-verified 2.0.0 work) |
| code | substitute | own read of the scoped diff; /code-review targets the whole branch from main, and the spec and security reviews already covered the parser |
| spec | ran |  |

## Safeguards

reach high, undo low, safety high; chosen: scenario-check, worktree, spec-review, probes, security-weighted, user-ok

your OK before merge: given 2026-11-29 (OK given after all review findings were fixed (0ddcc45))

## Scenarios

20 scenario(s): 20 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| quality-gates: Archive from a worktree whose verify passed | tests/kit/hooks.test.mjs |
| quality-gates: Archive from a worktree without verify | tests/kit/hooks.test.mjs |
| quality-gates: Worktree without its own kit stamp | tests/kit/hooks.test.mjs |
| quality-gates: Session in the main checkout | tests/kit/hooks.test.mjs |
| quality-gates: Archive aimed at the main checkout | tests/kit/hooks.test.mjs |
| quality-gates: Words in a commit message | tests/kit/hooks.test.mjs |
| quality-gates: Separator inside quotes | tests/kit/hooks.test.mjs |
| quality-gates: Real archive after another command | tests/kit/hooks.test.mjs |
| quality-gates: Archive through a wrapper | tests/kit/hooks.test.mjs |
| quality-gates: Backslash before a quote in PowerShell | tests/kit/hooks.test.mjs |
| quality-gates: Name only in a comment | tests/kit/verify.test.mjs |
| quality-gates: Test inside a comment | tests/kit/verify.test.mjs |
| quality-gates: Touched file preferred | tests/kit/verify.test.mjs |
| quality-gates: Untested scenario | tests/kit/verify.test.mjs |
| quality-gates: Checked by hand | tests/kit/verify.test.mjs |
| quality-gates: Part of a longer word | tests/kit/verify.test.mjs |
| quality-gates: Title of a table test | tests/kit/verify.test.mjs |
| quality-gates: Quote in a title | tests/kit/verify.test.mjs |
| skill-routing: Worktree chosen | tests/kit/lanes.test.mjs |
| skill-routing: No worktree | tests/kit/lanes.test.mjs |

## Docs sync

docs last updated: 2026-11-29 (2755e0c); code commits since: 2; no apply receipt  (date: 2026-11-29)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 0 | 0 | 0 | 5 |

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
| S1 | security review (medium) - archive-gate.mjs openspecArgs/archiveTargets: openspec counts only as a segment's first word, so wrapped archives now pass the gate (npx -y openspec archive x, bash -c "openspec archive x", env/time/then prefixes, (openspec ...), $(...), single &, PowerShell \" quote end); the old regex blocked them | fixed in a440055 | 2026-11-29 |
| V1 | review against the spec - quality-gates: Scenario name outside test titles \| plugins/kit/scripts/verify.mjs testTitles \| design D3 and the code comment include .each forms; the table form describe.each(table)('Title') isn't read (regex wants a quote right after the first paren). Test 'Part of a longer word' passes only via its it.only line | fixed in a440055 | 2026-11-29 |
| C1 | code review (low) - archive-gate.mjs openspecTarget: archive takes the first non-flag word, so a value flag before the name (openspec archive --store s add-x) yields 's' and the real name is skipped | fixed in a440055 | 2026-11-29 |
| X1 | edge-case probe - sleep 1 & openspec archive add-x; npx -y openspec archive add-x; env X=1 openspec archive add-x; unquoted $(npm prefix -g)/openspec archive add-x \| gated (openspec is the command); now allowed, the old whole-text regex blocked them | fixed in a440055 | 2026-11-29 |
| X2 | edge-case probe - PowerShell: git commit -m "C:\temp\"; openspec archive add-x (backslash before the closing quote, also any unclosed quote) \| gated; the splitter reads \" as an escaped quote and swallows the real archive | fixed in a440055 | 2026-11-29 |
| X3 | edge-case probe - bash -c "openspec archive add-x" or echo $(openspec archive add-x) \| spec unclear: a real archive inside quotes or a subshell is now allowed; decide whether intended | gated, spec says so; fixed in a440055 | 2026-11-29 |
| X4 | edge-case probe - scenario User's cart with test('user\'s cart'); a comment // it('escape') \| first named (code gives maybe, keeps the raw backslash); second maybe (code gives named, reads titles inside comments) | fixed in a440055 | 2026-11-29 |
| S2 | security review (low) - kit-project.mjs projectDir + archive-gate.mjs archived(): from a worktree, an archive aimed at the main checkout (absolute mv path, cd) is checked only against the worktree's openspec/changes, so it passes when the change isn't in the worktree | fixed in 0ddcc45 | 2026-11-29 |

<!-- kit-verify-data {"change":"github-issue-fixes","date":"2026-11-29","commit":"0ddcc45","type":"none","tests":[{"script":"test","required":false,"result":"pass"}],"items":[],"overrides":[],"reviews":{"spec":{"how":"ran","note":"","date":"2026-11-29"},"security":{"how":"ran","note":"built-in prompt run by a subagent, scoped to 38d8fd1..HEAD (the built-in diffs the whole branch from main, incl. the already-verified 2.0.0 work)","date":"2026-11-29"},"code":{"how":"substitute","note":"own read of the scoped diff; /code-review targets the whole branch from main, and the spec and security reviews already covered the parser","date":"2026-11-29"}},"scenarioCheck":[{"capability":"quality-gates","scenario":"Archive from a worktree whose verify passed","name":"quality-gates: Archive from a worktree whose verify passed","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive from a worktree without verify","name":"quality-gates: Archive from a worktree without verify","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Worktree without its own kit stamp","name":"quality-gates: Worktree without its own kit stamp","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Session in the main checkout","name":"quality-gates: Session in the main checkout","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive aimed at the main checkout","name":"quality-gates: Archive aimed at the main checkout","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Words in a commit message","name":"quality-gates: Words in a commit message","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Separator inside quotes","name":"quality-gates: Separator inside quotes","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Real archive after another command","name":"quality-gates: Real archive after another command","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive through a wrapper","name":"quality-gates: Archive through a wrapper","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Backslash before a quote in PowerShell","name":"quality-gates: Backslash before a quote in PowerShell","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Name only in a comment","name":"quality-gates: Name only in a comment","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Test inside a comment","name":"quality-gates: Test inside a comment","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Touched file preferred","name":"quality-gates: Touched file preferred","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Untested scenario","name":"quality-gates: Untested scenario","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Checked by hand","name":"quality-gates: Checked by hand","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Part of a longer word","name":"quality-gates: Part of a longer word","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Title of a table test","name":"quality-gates: Title of a table test","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"quality-gates","scenario":"Quote in a title","name":"quality-gates: Quote in a title","status":"named","test":"tests/kit/verify.test.mjs"},{"capability":"skill-routing","scenario":"Worktree chosen","name":"skill-routing: Worktree chosen","status":"named","test":"tests/kit/lanes.test.mjs"},{"capability":"skill-routing","scenario":"No worktree","name":"skill-routing: No worktree","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""}],"webUi":false,"scenarios":{"skill-routing: No worktree":{"test":"tests/kit/lanes.test.mjs","date":"2026-11-29"}},"safeguards":{"date":"2026-11-29","ratings":{"reach":{"level":"high","why":"changes a blocking hook's behaviour (archive gate) and the verify report's output, which other kit steps read"},"undo":{"level":"low","why":"reverting the commits undoes it fully; nothing written outside the repo"},"safety":{"level":"high","why":"touches the blocking archive gate hook"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"]},"docsSync":{"date":"2026-11-29","docsUpdated":{"commit":"2755e0c","date":"2026-11-29"},"codeCommitsSince":2,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":5,"unplanned":[]},"resolved":[{"item":"S1","what":"security review (medium)","detail":"archive-gate.mjs openspecArgs/archiveTargets: openspec counts only as a segment's first word, so wrapped archives now pass the gate (npx -y openspec archive x, bash -c \"openspec archive x\", env/time/then prefixes, (openspec ...), $(...), single &, PowerShell \\\" quote end); the old regex blocked them","note":"fixed in a440055","date":"2026-11-29"},{"item":"V1","what":"review against the spec","detail":"quality-gates: Scenario name outside test titles | plugins/kit/scripts/verify.mjs testTitles | design D3 and the code comment include .each forms; the table form describe.each(table)('Title') isn't read (regex wants a quote right after the first paren). Test 'Part of a longer word' passes only via its it.only line","note":"fixed in a440055","date":"2026-11-29"},{"item":"C1","what":"code review (low)","detail":"archive-gate.mjs openspecTarget: archive takes the first non-flag word, so a value flag before the name (openspec archive --store s add-x) yields 's' and the real name is skipped","note":"fixed in a440055","date":"2026-11-29"},{"item":"X1","what":"edge-case probe","detail":"sleep 1 & openspec archive add-x; npx -y openspec archive add-x; env X=1 openspec archive add-x; unquoted $(npm prefix -g)/openspec archive add-x | gated (openspec is the command); now allowed, the old whole-text regex blocked them","note":"fixed in a440055","date":"2026-11-29"},{"item":"X2","what":"edge-case probe","detail":"PowerShell: git commit -m \"C:\\temp\\\"; openspec archive add-x (backslash before the closing quote, also any unclosed quote) | gated; the splitter reads \\\" as an escaped quote and swallows the real archive","note":"fixed in a440055","date":"2026-11-29"},{"item":"X3","what":"edge-case probe","detail":"bash -c \"openspec archive add-x\" or echo $(openspec archive add-x) | spec unclear: a real archive inside quotes or a subshell is now allowed; decide whether intended","note":"gated, spec says so; fixed in a440055","date":"2026-11-29"},{"item":"X4","what":"edge-case probe","detail":"scenario User's cart with test('user\\'s cart'); a comment // it('escape') | first named (code gives maybe, keeps the raw backslash); second maybe (code gives named, reads titles inside comments)","note":"fixed in a440055","date":"2026-11-29"},{"item":"S2","what":"security review (low)","detail":"kit-project.mjs projectDir + archive-gate.mjs archived(): from a worktree, an archive aimed at the main checkout (absolute mv path, cd) is checked only against the worktree's openspec/changes, so it passes when the change isn't in the worktree","note":"fixed in 0ddcc45","date":"2026-11-29"}],"result":"pass","ok":{"date":"2026-11-29","note":"OK given after all review findings were fixed (0ddcc45)"}} -->
