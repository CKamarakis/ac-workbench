---
title: Checks before closing a change
---

## In short
`/kit:verify` checks a finished change before you close it: the tests, a security review, a code review, and whether the docs still match what was built. Failing tests and serious security problems stop the archive. Everything else is advice for you to decide on.

## You use it when
- All the tasks of a change are done and you want to close it.
- An archive was stopped because the check is missing or failed.
- You want someone to click through the app in a browser before a release.

## Key points
- Only hard failures block: a failing required test, a missing required test command, or a high-severity security finding. On a high-risk change you can choose to block on medium findings too.
- You can override a hard failure with a reason. The agent never overrides one on its own.
- Open decisions and "your OK before merge" are shown at archive, but they never block it.
- A browser check runs only when you ask. In a web app, the report suggests one when the change adds a page or new mouse, touch or key handling.

## How it works, roughly
`/kit:verify` runs the project's tests by its type's policy, `/security-review`, `/code-review`, a changed-files-without-tests check and the docs sync, and writes `verify.md`. A kit hook blocks archiving (the `openspec archive` command, the archive skill's first step, or moving the change folder into the archive) until that report passes or is overridden with a reason. Each test command gets up to 15 minutes. One that runs longer is stopped and reported as "ran out", not failed.

## Why

- **Archive gate**: the hook watches commands, not skills, because every way to archive ends in a command it can see. It ships in the kit plugin, so nothing is written into projects, and it does nothing outside kit projects. It is a guard rail, not security. [[tools-per-project]]
- **Archive gate covers moving the folder**: OpenSpec's archive skill doesn't call `openspec archive`. It moves the change folder itself, so the gate never saw it. Blocking only the move came too late, because the skill updates the main specs before it moves the folder. So the gate also blocks the skill's first step. A move written some other way, for example inside a script, still gets through.
- **Test command time limit**: a real project's integration suite (about 13.5 minutes) showed as failed in every report under the old 10-minute limit, and the user couldn't tell a time-out from a broken test. The limit is one number in `verify.mjs`, not a project setting. That is simpler, but a kit update resets a local edit (the message says so). The message shows the path with `~` for the home folder, because projects commit `verify.md`.
- **On-demand browser check**: in 18 of Acme's changes, every bug found after a build came with new interaction (pointer, touch, keys, gestures) or a new screen. Broad styling changes found none, and the number of files changed predicted nothing. So the report suggests a check on those two signals only, with no size threshold.
- **Review status recorded**: each review is marked as run, done by the agent instead, or skipped, so a report never looks clean just because a review silently didn't run.
- **Scenario-to-test check**: a test whose name matches the scenario counts for free, and the agent looks for the rest. Name matching alone wasn't enough, because this repo's tests don't always use scenario names.
