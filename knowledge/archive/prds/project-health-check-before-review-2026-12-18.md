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
- Success: on ac-workbench it finds what the by-hand check of 2026-12-18 found (the two bugs in `verify.mjs` and `next.mjs`, and the hotspot list). On the same commit, the parts that don't use AI give the same result every time.

## Scope

- **In:** a read-only `/kit:health` that writes one dated page. Warning lights, trends from git and the kit's own files, the top hotspots, an AI review of those hotspots only, and a comparison with the last page.
- **Out:** telemetry or any data sent off the machine, paid tools (SonarQube, CodeScene), CI, proving the kit's skills do good work (M20), docs-to-code drift (M19), and counting "fix" in commit messages (it mostly counts verify catching problems before merge).

## Requirements

### Run
- Given a project set up with the kit, when the user runs `/kit:health`, then the kit writes `knowledge/health/<date>.md` and changes nothing else. The page opens with one line ("green, with two small bugs to fix"), then the warning lights, trends, hotspots and what's next.

### Warning lights
- Each is pass, fail or not set: tests, the smoke test when the project has one, a dependency audit, the secrets hook, verify reports on archived changes, a size limit and a test time budget.

### Trends
- From git and the kit's files only: growth since the last release, changes that needed work after they were archived, and requirements rewritten 3 or more times.

### Hotspots and the AI review
- The page lists the 5 files changed most in 90 days, weighted by size. The rule of thumb for "time to refactor": a hotspot that had fixes after release and is about to change again.
- Given the hotspot list, when the user says yes (the kit gives a rough token cost first), then a fresh agent reviews only those files and gives each "refactor now", "watch" or "leave alone", citing `file:line`. The kit checks every claimed bug in the code before writing it on the page.

### Over time
- Given an earlier health page, when the check runs again, then the page says what got better or worse.
- It runs on request. `/kit:health` is offered once before a release, and `/kit:next` mentions it when the last page is more than 30 days old.

### Next steps and privacy
- The fixes worth doing are offered once as loose ends, on a yes.
- Nothing leaves the machine, and no usage data is collected.

## UX notes and assets

- Example page: `knowledge/health/2026-12-18-ac-workbench.md` (the by-hand run). Plain words throughout, so someone who doesn't read code can follow it.

## Risks

- **AI reviews differ from run to run.** Claimed bugs are checked in the code first, and only the parts that don't use AI are compared over time.
- **Detecting rework from commit messages is rough:** on ac-workbench, 4 of 7 matches were noise. Mitigation: label it as rough on the page, and improve it later.
- **Token cost of the AI review.** It only runs on a yes, with the cost said first.

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

- Which source records the by-hand check of 2026-12-18 (`knowledge/health/2026-12-18-ac-workbench.md`), and should success be judged only on the parts that don't use AI, with the two bugs as a check of the AI review?
- Is rework detection from commit messages in or out? If out, where do "fixes after release" and "about to change again" come from (archived changes that came back, open changes that touch the file)?
- Should the promise say "no usage data is collected, and code only goes to the model you already use, on a yes", and is the health page committed, git-ignored, or left to the user?
- What does the page say when limits aren't set, there are no release tags, history is under 90 days, there's no earlier page, the project isn't npm, or it runs twice in a day (overwrite or a new page)? And how is the file named?
- Is there a reason not to build on `tech-debt-skill` (MIT) or Qlty, and should a trial check that before building?

## Review findings

- kept: Goals and success measures | success relies on an unsourced by-hand check, and AI findings vary | which source records it, and judge success only on non-AI parts?
- kept: Scope vs refactor rule vs Risks | fix commits out but rule needs fixes after release | in or out, and where do the signals come from?
- kept: Next steps and privacy | AI review sends code to the model; page commit unclear | reword the promise, and commit or ignore the page?
- kept: Requirements | first-use and edge cases unclear | what does the page say in each case, same-day runs?
- kept: Scope (case for not building) | tech-debt-skill gave the best value | build on it or trial first?
