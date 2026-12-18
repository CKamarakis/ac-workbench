---
title: Project health check
status: Draft
sources:
  - notes/2026-12-18-self-review-of-code-health-and-metrics-for-the-kit-s-checks.md
  - notes/2026-11-20-project-health-docs-match-the-build-tests-cover-it-code-qual.md
  - notes/2026-11-20-research-tools-for-docs-drift-spec-to-test-tracing-and-code.md
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

People building products with Claude can't tell what condition their project is in. Tests pass, but nobody knows if the code is getting worse, which parts keep changing, or when it's time to refactor. Decisions change all the time, and the code changes with them, so the feeling of consistency is often wrong. Today the kit checks one change at a time (`/kit:verify`), never the whole project over time.

## Users

- The kit's author: a product manager who builds with Claude and doesn't read code line by line.
- People using the kit on their own projects, solo or in very small teams.

## Goals and success measures

- In one page, the user knows the project's condition: what's green, what's getting worse, and the few things worth fixing now.
- It answers "is it time to refactor?" with a reason, and says when to leave code alone.
- Success, measured against the by-hand check of 2026-12-18 (`knowledge/health/2026-12-18-ac-workbench.md`):
  - The parts that don't use AI (warning lights, trends, hotspot list) match it exactly, and give the same result every time on the same commit.
  - The AI review finds at least one of the two bugs that check found (`verify.mjs` re-run state, `next.mjs` missing OpenSpec) in 2 runs out of 2.

## Scope

- **In:** a read-only `/kit:health` that writes one dated page. Warning lights, trends from git and the kit's own files, the top hotspots, an AI review of those hotspots only, and a comparison with the last page.
- **Out:** telemetry or any data sent off the machine, paid tools (SonarQube, CodeScene), CI, proving the kit's skills do good work (M20), docs-to-code drift (M19), and counting "fix" in commit messages (it mostly counts verify catching problems before merge).

## Requirements

### Run
- Given a project set up with the kit, when the user runs `/kit:health`, then the kit writes `knowledge/health/<date>.md` and changes nothing else. The page opens with one line ("green, with two small bugs to fix"), then the warning lights, trends, hotspots and what's next.
- Given a page from earlier the same day, when it runs again, then it replaces that page.
- Health pages stay on the user's computer (git-ignored) by default, like reports. A setting in `.claude/kit.json` commits them.

### Warning lights
- Each is pass, fail or not set: tests, the smoke test when the project has one, a dependency audit, the secrets hook, verify reports on archived changes, a size limit and a test time budget.
- A limit the project hasn't set, or a light that doesn't fit the project (no npm, no smoke test), shows "not set", never a fail.

### Trends
- From git and the kit's files only: growth, changes that came back, and requirements rewritten 3 or more times.
- Growth is measured since the last release tag, or over 90 days when there are no tags. With less history than that, it's measured from the first commit, and the page says so.
- A change "came back" when a later change within 30 days of its archive rewrote or removed lines it added (from git's line history, not just the same files). Commit messages are not used. Touching the same files isn't enough: on a busy app (the Acme trial, 2026-12-18) that matched 87 of 88 changes.

### Hotspots and the AI review
- The page lists the 5 files changed most in 90 days, weighted by size.
- The rule of thumb for "time to refactor": a hotspot whose change came back, and that an active OpenSpec change is about to touch (its tasks or design name the file).
- Given the hotspot list, when the user says yes (the kit gives a rough token cost first), then a fresh agent reviews only those files and gives each "refactor now", "watch" or "leave alone", citing `file:line`. The kit checks every claimed bug in the code before writing it on the page.
- On a large app (over about 50k lines of code), the review is split by area, one agent each, and the token estimate says so before the yes. On the Acme trial that was 4 areas and well over 120k tokens.
- The review also reads the files the kit's checks rely on (gates, hooks, readers of the project's files), not only the hotspots: the trial's most serious finding was in a file that wasn't a hotspot.
- The AI review page has quick wins and a "looks bad but is fine" list, and on a re-run marks each earlier finding resolved or still open, and new ones as new. These ideas come from tech-debt-skill (MIT), credited on the page.

### Over time
- Given an earlier health page, when the check runs again, then the page says what got better or worse. With no earlier page, it says "first check".
- It runs on request. `/kit:health` is offered once before a release, and `/kit:next` mentions it when the last page is more than 30 days old.

### Next steps and privacy
- The fixes worth doing are offered once as loose ends, on a yes.
- No usage data is collected. Code goes only to the model the user already works with, and only for the AI review, on a yes.

## UX notes and assets

- Example page: `knowledge/health/2026-12-18-ac-workbench.md` (the by-hand run). Plain words throughout, so someone who doesn't read code can follow it.

## Risks

- **AI reviews differ from run to run.** Claimed bugs are checked in the code first, and only the parts that don't use AI are compared over time.
- **"Came back" is an estimate:** a later change can rewrite a line for a good reason. The page labels it as a signal, not a verdict.
- **Token cost of the AI review.** It only runs on a yes, with the cost said first.

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

- None. Build or reuse was answered on 2026-12-18 by a trial (`evals/trials/health-check-reuse.md`): build our own, and borrow tech-debt-skill's ideas for the AI review.
