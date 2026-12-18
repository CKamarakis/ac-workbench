---
title: "Project health: know the condition, sleep well"
sources:
  - notes/2026-12-18-self-review-of-code-health-and-metrics-for-the-kit-s-checks.md
  - notes/2026-11-20-project-health-docs-match-the-build-tests-cover-it-code-qual.md
  - notes/2026-11-20-research-tools-for-docs-drift-spec-to-test-tracing-and-code.md
---

# Project health: know the condition, sleep well

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- The goal is a known condition, not a perfect system: three layers plus feedback. Warning lights (pass/fail rules that must always hold: tests, smoke, secrets, size and time limits), trends from git and the kit's own files (hotspots, rework rate, decisions that keep changing), and an AI review on a schedule pointed at the top hotspots only
- No telemetry. Over-engineering is judged from what each project already holds locally (which skills left records, which steps were skipped), readable and deletable. Real problems come from people: GitHub issues and the M14 outside test
- When to refactor: a file is a hotspot, it had fixes after release, and it is about to change again. Otherwise leave it. No published threshold exists, so numbers are calibrated on our own history
- Start by hand on ac-workbench: trends from git, one AI review of the top 5 hotspots, a dated health page. Keep only the signals that told us something, then build them into the kit, then offer a read-only health check to users' projects
- M20 (proving the kit's skills do good work) stays its own track. Superpowers not needed for the by-hand run

## Open questions

- Q1 Which signals from the by-hand run are worth building into the kit?
- Q2 Where the health page lives in a user's project, and how often it runs

<!-- kit-explore-undo {"new":true} -->
