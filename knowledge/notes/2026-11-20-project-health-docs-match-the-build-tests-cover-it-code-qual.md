---
title: "Project health: docs match the build, tests cover it, code quality visible"
date: 2026-11-20
tags:
  - health
  - docs
  - tests
  - code-quality
source: voice
---

The user builds products as a product manager and wants comfort, across a whole project (not one change at a time), on three things:

1. **Docs match what's built.** What's live is what the PRDs and specs say; every change is documented, including changes made outside an OpenSpec change.
2. **Tests cover the real functionality.** Every spec scenario has a test; one way to run everything (unit, smoke, browser) and know "we're good".
3. **Code quality is visible.** What needs refactoring or re-engineering, in plain words, so a non-engineer can see it exists and how bad it is.

What the kit has today (checked 2026-11-20):
- `/kit:verify` does a docs sync, a scenario-to-test check and `/code-review`, but per change only.
- The scenario check (`verify.mjs` `deltaScenarios` / `scenarioCheck`) reads only the change's delta specs, and counts a scenario as tested when its title appears in a `*.test.*` / `*.spec.*` file. Reusable for the main specs with a small change; the title match is weak evidence (named is not the same as checked).
- `/kit:status` flags mismatches between roadmap, PRDs, OpenSpec and git, not between docs and code.
- `npm run smoke` covers only the kit itself, not the user's projects.

Ideas: a read-only health report per project with a traffic light per area, dated so runs can be compared; first run one by hand on the user's projects before building anything. Research what existing tools already do before building (2026-11-20).

Split into three roadmap milestones: M19 docs alignment, M20 test confidence, M21 code health.
