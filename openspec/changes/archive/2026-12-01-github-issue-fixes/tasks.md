# Tasks

## 1. Archive gate reads the session's project folder (issue #4, part 1)

- [x] 1.1 In a throwaway kit project in `../temp`, enter a worktree with `EnterWorktree` and log one PreToolUse event's `cwd` with a temporary hook. Verify whether it is the worktree path, record the result in `design.md` Risks, and if it isn't, switch to the fallback there before 1.2.
- [x] 1.2 Change `projectDir()` in `plugins/kit/hooks/kit-project.mjs` to walk up from `event.cwd` to the nearest `.claude/kit.json` or `openspec/`, falling back as today, and let `isKitProject` also accept the started-in folder's stamp (design D1). Verify with new `tests/kit/hooks.test.mjs` cases for the four scenarios of "Archive gate reads the session's project folder".
- [x] 1.3 Check the explore reminder and the tool review reminder still pass their existing tests with the new helper (`npm test`).

## 2. Archive commands count only as the command itself (issue #4, part 2)

- [x] 2.1 Add the quote-aware segment splitter to `plugins/kit/hooks/archive-gate.mjs` and run `ARCHIVE` / `INSTRUCTIONS` per segment, on the segment's first word (design D2). Verify with hooks tests for "Words in a commit message", "Separator inside quotes" and "Real archive after another command", and confirm every existing archive-gate test still passes.

## 3. Scenario-to-test check uses test titles (issue #2)

- [x] 3.1 In `plugins/kit/scripts/verify.mjs`, extract test titles, match the scenario name as whole words, add the `maybe` status, and prefer a changed file (design D3). Verify with `tests/kit/verify.test.mjs` cases for "Name only in a comment", "Part of a longer word" and "Touched file preferred", plus the existing scenario tests.
- [x] 3.2 Show `maybe` in the verify report's Scenarios table, the `scenarios` CLI output and the advisory item. Verify with a report snapshot assertion.
- [x] 3.3 Update `plugins/kit/skills/verify/SKILL.md` step 5 so the agent also checks each `maybe` scenario and records the real test or a hand check. Verify with `npm run evals` for the verify skill.

## 4. Worktree command shapes (issue #3)

- [x] 4.1 Extend the worktree sentence in `plugins/kit/scripts/lanes.mjs` (design D4) and update `tests/kit/fixtures/routing-block.golden.md`. Verify with `tests/kit/lanes.test.mjs` and a test that the block names one command per call, scratchpad scripts, and no heredocs or chains.

## 5. Release and integration

- [x] 5.1 Bump the plugin version in `plugins/kit/.claude-plugin/plugin.json` and add a CHANGELOG entry naming issues #2, #3 and #4. Verify `npm test` passes.
- [x] 5.2 Run `npm run smoke:check` (and `npm run smoke` if it recommends one), and report what it says.

## 6. Fixes from verify

- [x] 6.1 Archive gate: count an `openspec` run anywhere in a segment except a printing command's text; split at a single `&`; PowerShell's own escape character; every plain word after `archive` a candidate (verify S1, C1, X1-X3). Verify with hooks tests "Archive through a wrapper" and "Backslash before a quote in PowerShell".
- [x] 6.2 Scenario check: read `.each(table)('title')`, unescape titles, skip tests in comments (verify V1, X4). Verify with verify tests "Title of a table test", "Quote in a title", "Test inside a comment".

- [x] 6.3 Archive gate: check an archive aimed at another folder (a move's full path, a `cd` before `openspec`) in the project at or above that folder (verify S2). Verify with hooks test "Archive aimed at the main checkout".

## Workflow follow-up

- `/kit:verify`, then archive, then merge `github-issue-fixes` into main when the user says.
- Close issues #2, #3 and #4 with a link to the merge commit, on the user's yes.
