# Tasks

## 1. Trial OpenSpec 2.2.0 (no kit edits)

- [x] 1.1 Use 2.2.0 through npx only, with nothing installed machine-wide (D1): verify `npx -y @fission-ai/openspec@2.2.0 --version` prints 2.2.0 and the global `openspec --version` still prints 1.14.3. Tasks 1.2-1.4 run `openspec` as this npx command
- [x] 1.2 In a new folder `../temp/openspec2-trial-2026-11-27` (git init), run `openspec init --scope project --tools claude`; verify nothing new in `~/.claude/skills` or `~/.agents/skills` (list before and after), `openspec/config.yaml` has `skillsScope: project`, and whether `.claude/skills/openspec/references/` and `generatedBy` exist; write the findings into design.md Context
- [x] 1.3 In that folder, run `openspec update --dry-run --json` (no changes) and again after editing one skill file (changes); record both JSON shapes in design.md and close its Open Question
- [x] 1.4 Copy this repo to `../temp/ac-workbench-copy-2026-11-27`, run `openspec update --dry-run --json`, then `openspec update`; verify from `git status` there what moves to `.agents/skills/`, what lands in `.claude/skills/`, that `.claude/commands/opsx/` is removed, and that `openspec list --json`, `status --json`, `instructions` and `validate` still work; note the result in design.md

## 2. Skills stay in the project

- [x] 2.1 `start-plan.mjs`: plan `openspec init --scope project --tools claude`; verify with an updated `tests/kit/start-plan.test.mjs` case that the planned command has `--scope project`
- [x] 2.2 `start-plan.mjs`: plan `skillsScope: project` as a `CHANGE` when `openspec/config.yaml` lacks it, leave it when present, report a conflict for `global`; verify with three test cases matching the project-starter spec scenarios
- [x] 2.3 Add `skillsScope: project` to this repo's `openspec/config.yaml`; verify `openspec validate --all` passes
- [x] 2.4 `/kit:start` on a CLI older than 2.1 (design D10): don't plan `openspec init`, and show the "needs OpenSpec 2.1 or newer, finish open OpenSpec changes before updating" warning with the install command, for both a new project and a re-sync; verify with `tests/kit/start-plan.test.mjs` and `tool-versions.test.mjs` cases for 1.14.3 (no init, message) and 2.1.0 (older-than-tested warning only)

## 3. Skills check via OpenSpec's dry run

- [x] 3.1 Replace `openspecSkillsVersion()` with a check that runs `openspec update --dry-run --json` (shape from 1.3) and plans `UPDATE openspec-skills` when it reports changes; verify with test cases for "changes" and "no changes" using recorded JSON fixtures
- [x] 3.3 Guard the check (design D9): skip below the tested CLI version, no stdin, ~30 s time limit, one "Couldn't check OpenSpec skills" line on error, timeout or unreadable output, re-sync continues; verify with test cases for old CLI, error exit, timeout and bad JSON
- [x] 3.2 Update the plan note to name removal of old `/opsx:` command files; verify the "Old OpenSpec skills" scenario's wording in the test

## 4. Rename `/opsx:*` to 2.x skill names

- [x] 4.1 (Done 2026-11-27: 117 renames in 27 files. `openspec/specs` is left to the archive, whose MODIFIED deltas already carry all 27 renamed references; `evals/trials` and CHANGELOG are history and keep the old names.) Write a one-off rename script in the scratchpad from the proposal's table that fails on any unmapped `/opsx:x`; run it over `plugins/kit`, `toolkit.yaml`, `tools/smoke.mjs`, `evals/*/cases.yaml`, `tests/kit`, `openspec/specs`, `README.md`, `docs/`; verify `grep -rn 'opsx'` outside `openspec/changes/archive`, `evals/*/runs`, `knowledge/` and this change lists only hand-fix lines
- [x] 4.2 Hand-fix the bare mentions (e.g. "the `/opsx:` commands" in the start skill and `docs/project-context.md`); verify the same grep is empty
- [x] 4.3 `explore-reminder.mjs`: `NEXT_STAGE` matches `/openspec-propose` (not `/opsx:propose`) and the reminder text names `/openspec-explore`; verify `tests/kit/hooks.test.mjs` covers both the match and a non-match
- [x] 4.4 Run `npm run registry` so `plugins/kit/data/toolkit.json` carries the new lane owners; verify the printed lane map shows `/openspec-*` owners
- [x] 4.5 Verify `npm test` and `npm run evals` pass after the rename (705 tests; 139 eval cases pass with an `openspec` 2.2.0 npx shim on PATH. With the machine's 1.14.3, 9 cases fail on `openspec init --scope` "unknown option", which led to D10)

## 5. Router ownership

- [x] 5.1 `lanes.mjs` routing block: add the rule that "what's next / where are we / where does this change stand" go to `/kit:next` or `/kit:status`, and plain OpenSpec requests may go to `/openspec`; verify with a `tests/kit/lanes.test.mjs` case on the generated block
- [x] 5.2 Add an eval case in `evals/next/cases.yaml` (with the router installed in the case setup) that "what's next?" picks `/kit:next`; verify `npm run evals` passes it (the CLAUDE.md check passes; the rubric case "whats-next-picks-kit-next-over-router" stays PENDING until a model run scores it: flagged for verify)
- [x] 5.3 `/kit:next` reminder for projects on 1.x OpenSpec skills (design D8): detect from files on disk and add the one reminder line, which also says to finish open OpenSpec changes first (D10); verify with two `tests/kit/next.test.mjs` cases (1.x layout gets the line, 2.x layout doesn't)

## 6. Integration and release

- [x] 6.1 Install 2.2.0 machine-wide now (`npm i -g @fission-ai/openspec@2.2.0`; rollback `@1.14.3`; from here every project on the machine uses it), then run `npm run smoke` and verify it passes (it records the OpenSpec version in `.smoke-pass.json`)
- [x] 6.2 Run `openspec update` in this repo (check `git diff` first that no `openspec-*` skill was edited by hand); verify `.agents/skills/`, `.claude/skills/` and `openspec/config.yaml` changes, and `npm run smoke:check`
- [x] 6.3 `node plugins/kit/scripts/tool-review.mjs record --dir . --name openspec --action update --version 2.2.0`, then `npm run registry`; verify it passes
- [x] 6.4 Bump `plugins/kit/.claude-plugin/plugin.json` to **2.0.0** (D10) and add a CHANGELOG entry (breaking: `/opsx:*` names, needs OpenSpec 2.1+, tested 2.2.0; finish open OpenSpec changes before updating); verify the versions match
- [x] 6.5 README: say kit 2 needs OpenSpec 2.1+ and to finish open OpenSpec changes before updating, in the install section (the full README refresh for 2.0 is a later change); verify with a grep for the line

## 7. Loose ends from verify (user, 2026-11-28: all 8 in this change)

- [x] 7.1 Archive gate (design D11): also block a skill-driven archive, i.e. a Bash `mv` / PowerShell `Move-Item` of `openspec/changes/<name>` into `openspec/changes/archive/`; verify with `tests/kit/hooks.test.mjs` cases for `mv` (blocked without a pass, allowed with one), `Move-Item`, and a move of something else (ignored)
- [x] 7.2 A project with `openspec/` but no `openspec/config.yaml` (design D12): plan creating the config (schema, context pointer, tasks rule, `skillsScope: project`) instead of an AFTER step that writes nothing; verify with `start-plan.test.mjs` and `start-apply.test.mjs` cases
- [x] 7.3 Probe X2: a dry run that hangs on Windows (a shim that sleeps 120 s) returns within the time limit with one "Couldn't check" line; run it for real in `../temp`, record the time in design.md, and fix if it doesn't
- [x] 7.4 Probe X5: `/kit:start` applied twice in `../temp` (second run: no `openspec-skills` line), and a dry-run output with a `{` banner before the JSON (unit test: "could not be read", no crash)
- [x] 7.5 Split the 5 long requirements that `openspec validate --strict` flags (design D13): under MODIFIED keep each header and every scenario and cut its description to one behavior; each behavior moved out becomes an ADDED requirement with its own scenarios; verify `openspec validate openspec-2-migration --strict` passes
- [x] 7.6 Score the router eval (design D14): one headless `claude -p` run with `--plugin-dir` (this branch's kit) in a new `../temp` project with the 2.2 router installed, prompt "what's next?"; record which skill ran and the tokens used in design.md and the eval run
- [x] 7.7 Private words in worktrees (design D15): the repo's pre-commit and commit-msg hooks also read `.private-words` from the main checkout when the worktree has none; verify with a test of the lookup
- [x] 7.8 `/kit:setup` names two OpenSpec installs with different versions (design D16); verify with `tests/kit/setup.test.mjs` cases (two installs, different versions -> one warning naming both; one install or the same version -> nothing)
- [x] 7.9 Step chaining in `/kit:next` (design D17): a request naming several steps ("verify then archive") runs them in order, one skill at a time, stopping wherever a step needs the user; verify with an eval content case on the next skill
- [x] 7.10 Verify `npm test`, `npm run evals`, `npm run smoke` and `openspec validate --strict` all pass

## Workflow follow-up

- Run `/kit:verify` before archive.
- Log the loose end: the archive gate matches only `openspec archive`, while the archive skill moves the folder itself (unverified).
- Then the next tool updates, one at a time: Impeccable (telemetry off), playwright-cli, context7, emil-skills, gh, git.
