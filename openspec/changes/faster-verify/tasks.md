# Tasks

## 1. Recording while the tests run (M35 T1)

- [x] 1.1 `verify.mjs run` writes a `running` report with the `T:running` HARD item before the first command, and `result()` returns `running` (D1). Verify with tests in `tests/kit/verify.test.mjs`: a `finding` call during a run (fake `run` that records a finding before returning) succeeds, and `verifyStatus` reads `running` for a stopped run
- [x] 1.2 At the end, `run` re-reads the report and keeps every field it doesn't own (D1). Verify with tests: a review, a scenario link, a docs sync, a resolve and a browser check recorded during the run are all still there after it
- [x] 1.3 Reuse test results on the same code, with `--fresh` (D2). Verify with tests: same fingerprint after a pass runs no command and marks the rows reused, a changed file runs them, an earlier failure runs them, `--fresh` runs them
- [x] 1.4 `docs-sync` refreshes `O:decisions`, and a code finding without a severity is `medium` with a printed note (D6). Verify with tests for both
- [x] 1.5 Update the verify skill: start `run` in the background first, record while it runs, no re-run just to record, and `--fresh`. Verify the evals in `evals/verify/cases.yaml` still match the text, and add one case for "record a review while the tests run"

## 2. Checks that broke later (M35 T2)

- [x] 2.1 Policy entries take `also` and `when` (always, present, offered), and `tools/validate-registry.mjs` validates them (D3). Verify with tests in `tools/validate-registry.test.mjs` (an unknown `when` is rejected) and `tests/kit/verify.test.mjs` (`type-check` found under `typecheck`, a missing `present` script adds no row or item)
- [x] 2.2 Read Acme's `package.json` script names for the type check, browser tests, lint and build (read-only, from its folder, names only), then set the web-ui policy in `toolkit.yaml` (D3) and run `npm run registry`. Verify that the registry passes and the lane map prints as before
- [x] 2.3 `run --with build` and the build offer signals: new dependency, config files, pages (D3). Verify with tests: a new package gives an `offer` line naming it, a component-only change gives none, a failed build is HARD
- [x] 2.4 Update the verify skill and the report text: what blocks (type check, browser tests, build) and what is advice (lint), and the one build offer. Verify with an eval case for the build offer

## 3. Security review only when it matters (M35 T4)

- [x] 3.1 The security-need pattern and safety rating in `run`, recording `not needed` with its reason, and clearing it when needed (D4). Verify with tests: a styles-only change gets `not needed` and no `R:security` item, `app/api/upload/route.ts` makes it needed, a high safety rating makes it needed, an earlier `ran` is kept
- [x] 3.2 Update the verify skill's security step: skip when the report says `not needed`, run on the user's ask. Verify with an eval case for a copy-only change

## 4. Fix all, and test first (M35 T5, T6)

- [x] 4.1 `verify.mjs open` and `verify.mjs keep --item --reason`, with a "Kept" section in the report (D5). Verify with tests: `open` lists only unresolved, unkept findings, `keep` refuses a HARD item and needs a reason
- [x] 4.2 Verify skill step for "fix all": the open list plus the round's loose ends, each fixed and resolved or kept, `open` empty before the re-run. Verify with an eval case for "fix all" with one of four left
- [x] 4.3 Routing block rules in `lanes.mjs`: test first for bug fixes, and fix all means all (D5, D9). Verify with tests in `tests/kit/lanes.test.mjs` that both rules are in the routing block

## 5. Spec review per task group, replacing subagents (M35 T7)

- [ ] 5.1 `ready.mjs`: replace `subagents` with `group-review`, count `tasks.md` groups, `groupWhy`, refuse `--subagents-why` and `subagents` with the 2.5.0 message, and render old `subagents` data as no longer used (D7). Verify with tests in `tests/kit/ready.test.mjs` for each
- [ ] 5.2 Routing block in `lanes.mjs`: the group-review build steps, no Superpowers or subagents, and an old `subagents` choice builds without them (D7). Verify with tests in `tests/kit/lanes.test.mjs`
- [ ] 5.3 Ready skill: the group-review recommendation and reason, the Superpowers install offer removed. `kit:spec-reviewer` description: used during apply too. Verify with the ready evals, plus one case for 6 task groups
- [ ] 5.4 `toolkit.yaml` Superpowers entry: `reason` and the comment no longer say the kit calls it, and the start skill's opt-in example no longer names it. Run `npm run registry` and verify it passes

## 6. CI after the push (M35 T3)

- [ ] 6.1 Read the gh manual for `gh run list --commit` and `gh run watch --exit-status` and note the flags and JSON fields in the design (D8, unverified until then)
- [ ] 6.2 `close.mjs ci` and `summary --ci` (D8). Verify with tests in `tests/kit/close.test.mjs` using a fake gh runner: failed, running, passed, none, and unchecked (no gh, a non-GitHub remote)
- [ ] 6.3 Close skill: run `ci` after a successful push, a failed CI first, offer once to wait while running, nothing when nothing was pushed. Verify with an eval case for a red CI

## 7. Integration

- [ ] 7.1 Run `npm test` and `npm run evals`, and fix what fails
- [ ] 7.2 Run `npm run smoke:check` and then `npm run smoke`, and report what they say
- [ ] 7.3 Roadmap: tick M35 T1 to T7 as each lands, and update Now. Verify with `roadmap.mjs report`

## Workflow follow-up

- `/kit:verify`, then `/openspec-archive-change`, then `/kit:close`. No merge until the user says.
- No kit version bump or CHANGELOG entry in this change (the user does that at release).
