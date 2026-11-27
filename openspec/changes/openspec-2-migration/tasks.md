# Tasks

## 1. Trial OpenSpec 2.2.0 (no kit edits)

- [ ] 1.1 Use 2.2.0 through npx only, with nothing installed machine-wide (D1): verify `npx -y @fission-ai/openspec@2.2.0 --version` prints 2.2.0 and the global `openspec --version` still prints 1.14.3. Tasks 1.2-1.4 run `openspec` as this npx command
- [ ] 1.2 In a new folder `../temp/openspec2-trial-2026-11-27` (git init), run `openspec init --scope project --tools claude`; verify nothing new in `~/.claude/skills` or `~/.agents/skills` (list before and after), `openspec/config.yaml` has `skillsScope: project`, and whether `.claude/skills/openspec/references/` and `generatedBy` exist; write the findings into design.md Context
- [ ] 1.3 In that folder, run `openspec update --dry-run --json` (no changes) and again after editing one skill file (changes); record both JSON shapes in design.md and close its Open Question
- [ ] 1.4 Copy this repo to `../temp/ac-workbench-copy-2026-11-27`, run `openspec update --dry-run --json`, then `openspec update`; verify from `git status` there what moves to `.agents/skills/`, what lands in `.claude/skills/`, that `.claude/commands/opsx/` is removed, and that `openspec list --json`, `status --json`, `instructions` and `validate` still work; note the result in design.md

## 2. Skills stay in the project

- [ ] 2.1 `start-plan.mjs`: plan `openspec init --scope project --tools claude`; verify with an updated `tests/kit/start-plan.test.mjs` case that the planned command has `--scope project`
- [ ] 2.2 `start-plan.mjs`: plan `skillsScope: project` as a `CHANGE` when `openspec/config.yaml` lacks it, leave it when present, report a conflict for `global`; verify with three test cases matching the project-starter spec scenarios
- [ ] 2.3 Add `skillsScope: project` to this repo's `openspec/config.yaml`; verify `openspec validate --all` passes

## 3. Skills check via OpenSpec's dry run

- [ ] 3.1 Replace `openspecSkillsVersion()` with a check that runs `openspec update --dry-run --json` (shape from 1.3) and plans `UPDATE openspec-skills` when it reports changes; verify with test cases for "changes" and "no changes" using recorded JSON fixtures
- [ ] 3.3 Guard the check (design D9): skip below the tested CLI version, no stdin, ~30 s time limit, one "Couldn't check OpenSpec skills" line on error, timeout or unreadable output, re-sync continues; verify with test cases for old CLI, error exit, timeout and bad JSON
- [ ] 3.2 Update the plan note to name removal of old `/opsx:` command files; verify the "Old OpenSpec skills" scenario's wording in the test

## 4. Rename `/opsx:*` to 2.x skill names

- [ ] 4.1 Write a one-off rename script in the scratchpad from the proposal's table that fails on any unmapped `/opsx:x`; run it over `plugins/kit`, `toolkit.yaml`, `tools/smoke.mjs`, `evals/*/cases.yaml`, `tests/kit`, `openspec/specs`, `README.md`, `docs/`; verify `grep -rn 'opsx'` outside `openspec/changes/archive`, `evals/*/runs`, `knowledge/` and this change lists only hand-fix lines
- [ ] 4.2 Hand-fix the bare mentions (e.g. "the `/opsx:` commands" in the start skill and `docs/project-context.md`); verify the same grep is empty
- [ ] 4.3 `explore-reminder.mjs`: `NEXT_STAGE` matches `/openspec-propose` (not `/opsx:propose`) and the reminder text names `/openspec-explore`; verify `tests/kit/hooks.test.mjs` covers both the match and a non-match
- [ ] 4.4 Run `npm run registry` so `plugins/kit/data/toolkit.json` carries the new lane owners; verify the printed lane map shows `/openspec-*` owners
- [ ] 4.5 Verify `npm test` and `npm run evals` pass after the rename

## 5. Router ownership

- [ ] 5.1 `lanes.mjs` routing block: add the rule that "what's next / where are we / where does this change stand" go to `/kit:next` or `/kit:status`, and plain OpenSpec requests may go to `/openspec`; verify with a `tests/kit/lanes.test.mjs` case on the generated block
- [ ] 5.2 Add an eval case in `evals/next/cases.yaml` (with the router installed in the case setup) that "what's next?" picks `/kit:next`; verify `npm run evals` passes it
- [ ] 5.3 `/kit:next` reminder for projects on 1.x OpenSpec skills (design D8): detect from files on disk and add the one reminder line; verify with two `tests/kit/next.test.mjs` cases (1.x layout gets the line, 2.x layout doesn't)

## 6. Integration and release

- [ ] 6.1 Install 2.2.0 machine-wide now (`npm i -g @fission-ai/openspec@2.2.0`; rollback `@1.14.3`; from here every project on the machine uses it), then run `npm run smoke` and verify it passes (it records the OpenSpec version in `.smoke-pass.json`)
- [ ] 6.2 Run `openspec update` in this repo (check `git diff` first that no `openspec-*` skill was edited by hand); verify `.agents/skills/`, `.claude/skills/` and `openspec/config.yaml` changes, and `npm run smoke:check`
- [ ] 6.3 `node plugins/kit/scripts/tool-review.mjs record --dir . --name openspec --action update --version 2.2.0`, then `npm run registry`; verify it passes
- [ ] 6.4 Bump `plugins/kit/.claude-plugin/plugin.json` and add a CHANGELOG entry (breaking: `/opsx:*` names, OpenSpec 2.2.0 required); verify the versions match

## Workflow follow-up

- Run `/kit:verify` before archive.
- Log the loose end: the archive gate matches only `openspec archive`, while the archive skill moves the folder itself (unverified).
- Then the next tool updates, one at a time: Impeccable (telemetry off), playwright-cli, context7, emil-skills, gh, git.
