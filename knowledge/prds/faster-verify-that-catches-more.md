---
title: Faster verify that catches more
status: Ready
sources: []
change: faster-verify
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

On Acme, `/kit:verify` was slow because it repeated itself, and it still let breaks through. Evidence: the Acme transcript review of 2026-12-19 (27 sessions, private notes) and `evals/trials/superpowers-review-2026-12-19.md`.

- **Slow.** One test run takes 7 to 10 minutes. At least 22 changes ran it 3 to 6 times. Some re-runs were only to record a review, the docs sync or the scenario links. Recording a finding while the tests ran failed with "no report yet" in at least 15 changes, and twice a finished run wrote over a review that was already recorded.
- **Misses things.** The web-ui policy runs only `test` and `test:integration`. At least 10 browser test breaks and 6 lint or type errors reached `main`, and the production build failed once after verify passed.
- **Nobody saw red CI.** CI failed on 13 pushes and no session looked.
- **Effort in the wrong place.** `/security-review` ran in 14 verify rounds and nothing it found was acted on. The spec reviewer was the best bug-finder, but it only runs at the end.
- **Fixes come back.** "Fix all" was answered at least 30 times, and partial fixes (3 of 4) led to more verify rounds. 6 bugs came back after fixes that had no failing test first.

The bet: if verify runs its tests once per round, runs the checks that broke later, and spends review effort where bugs are, a change is checked in about 10 minutes and fewer breaks reach `main`.

## Users

- The kit's author, a solo builder who works with Claude on several projects and doesn't read code line by line.
- Other people using the kit on web projects, solo or in very small teams.

## Goals and success measures

- **Goal:** one test run per verify round, and the checks that broke on Acme run before the archive.
- **Measure:** on the next 5 Acme changes, the tests run at most twice per change, and no finding fails to record. Measured from the transcripts, like the 2026-12-19 review.
- **Measure:** on those changes, no type error or browser test break reaches `main` through a verified change.
- **Must not get worse:** the bugs the reviews find. The spec reviewer and `/code-review` keep running as today.

## Scope

**In:**
- Reviews, findings, docs sync and scenario links can be recorded while the tests run, and a finished run never wipes them.
- A re-run on the same code, after a pass, doesn't run the tests again.
- The type check, lint and browser tests in the web-ui policy when the project has the script, and an optional build.
- `/kit:close` reads the CI result of the pushed commit.
- `/security-review` only for risky changes.
- "Fix all" checked item by item before verify runs again.
- A bug fix starts with a test that fails on the old code.
- A spec review per task group during the build on big or risky changes. It replaces the "build with subagents" safeguard and its Superpowers wiring.

**Out (and why):**
- Worktree setup and the archive gate hook (M36, another track).
- Flaky tests that fail under load. Seen 4 times, and the cause is in the project's tests, not the kit.
- Running CI itself or adding a CI workflow. Close only reads what CI already reports.
- Earlier pictures for designs the user rejects. The visual check is too new to judge.

## Requirements

### Recording while tests run
- Given `verify.mjs run` has started, when a review finding is recorded before the tests finish, then it is recorded, and it is still in the report after the run ends.
- Given a review, docs sync, scenario link or OK is recorded, when a later run ends, then it is still there.
- Given a run was stopped half way, when the report is read, then it says the tests didn't finish, and the archive stays blocked until a run finishes.
- Given the docs sync was recorded, then the report shows open decisions without a new test run.
- A code finding recorded with no severity gets `medium`, so it is never recorded twice.

### One run per round
- Given the last run passed, when verify runs again and the code is the same, then the tests are not run again and the report says it reused the earlier result. The user can force a fresh run.

### Checks that broke later (web-ui projects)
- Given the project has a type check script, when verify runs, then it runs it, and a failure blocks the archive.
- Given the project has a browser test script, when verify runs, then it runs it, and a failure blocks the archive.
- Given the project has a lint script, when verify runs, then it runs it, and a failure is advice only.
- Given the project has none of these scripts, then nothing new is reported.
- Given the change adds a dependency, or touches config files or pages, when verify runs, then it offers the build once. Otherwise the build runs only when the user asks. A failed build blocks the archive.

### CI after a push
- Given close pushed a commit to GitHub, when close ends, then it says whether CI passed, failed or is still running, with a link. When it failed, it says so first.
- Given CI is still running, then close offers to wait for it and report the result.
- Given there is no `gh`, no GitHub remote or no CI, then close says in one line that CI wasn't checked and why.

### Security review only when it matters
- Given the change's files touch login, permissions, stored data, uploads or the API, or `/kit:ready` rated safety high, when verify runs, then it runs `/security-review`.
- Otherwise the report records the security review as "not needed", with the reason. The user can still ask for it.

### Fix all means all
- Given the user says "fix all" after verify, when the fixes are done, then every open finding and loose end from that round is either fixed or named with a reason, and the list is checked before verify runs again.

### Test first for bug fixes
- Given a bug is being fixed (a user report or a review finding), then a test that fails on the old code is written and seen to fail before the fix, unless a test isn't practical, and then the reason is said.

### Spec review per task group
- Given any safeguard rating is high, or `tasks.md` has 5 or more task groups, when `/kit:ready` recommends safeguards, then it recommends a spec review after each task group. 5 is a first guess, to be tuned.
- Given that safeguard is chosen, when a task group is done during apply, then the spec reviewer checks that group's diff against the specs, and its findings are fixed before the next group.
- The "build with subagents" safeguard and the Superpowers wiring in `/kit:ready` and the routing block are removed. A change that already chose subagents still verifies.

## UX notes and assets

- Verify, step by step: start the tests in the background, then run the reviews and the docs sync while they run, record as you go, and read the report when the tests finish.
- The report says what ran and what was left out on purpose ("security review: not needed, no login, data or API files").

## Risks

| Risk | How we'd notice | What we'd do |
|---|---|---|
| A risky change skips the security review | A security bug found later in a change marked "not needed" | Widen the file signals, or rate safety high in ready |
| The browser suite is slow or already red on `main` | Verify rounds over 15 minutes, or blocks on failures the change didn't cause | The user overrides with a reason. A loose end to fix `main` |
| Group reviews cost too many tokens | The user drops the safeguard often | Raise the group threshold |
| Two writes to the report at once lose one | A finding missing after the run | The run re-reads the report just before it saves |

## Parts

| Part | Title |
|---|---|

## Open questions

- None. Answered on 2026-12-19: type check and browser tests block, lint is advice. The build is offered on risky changes. Security review for risky files or high safety. Group review at high risk or 5 or more groups.
