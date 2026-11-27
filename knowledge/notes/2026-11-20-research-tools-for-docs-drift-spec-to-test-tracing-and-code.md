---
title: "Research: tools for docs drift, spec-to-test tracing and code health"
date: 2026-11-20
tags:
  - health
  - research
source: text
---

Desk research 2026-11-20 for M19, M20 and M21. I read docs and listings only; nothing was trialled.

**Docs alignment and spec→test tracing (M19, M20)**
- Tessl spec-as-source (works on OpenSpec):
  - adds `[@test]` links and `targets:` to specs;
  - checks spec → requirement → code → test;
  - fails CI on drift.
  - Links work per requirement, not per scenario. The checker is a `.sh` script, which may not run on Windows (unverified).
  - https://tessl.io/registry/spec-driven-development/spec-as-source/3.1.1/files/skills/spec-verify/SKILL.md
- BMAD TEA `trace`:
  - a requirement→test matrix rated FULL, PARTIAL or NONE;
  - a PASS, CONCERNS or FAIL gate written as JSON;
  - tests tagged `[REQ-x]`.
  - Best design to copy. https://bmad-code-org.github.io/bmad-method-test-architecture-enterprise/how-to/workflows/run-trace
- openspec-drift skill (MIT, v0.1.0):
  - nine kinds of drift, checked both ways;
  - every finding cites a file and line;
  - checks it can't run show as NOT_CHECKED.
  - Assumes GSD planning files. https://raw.githubusercontent.com/mshegolev/gsd-openspec-integration/main/capabilities/openspec/skills/openspec-drift/SKILL.md
- `/opsx:verify` (OpenSpec): an AI check for completeness, correctness and coherence. It runs once and leaves no lasting map. https://github.com/Fission-AI/OpenSpec/blob/main/docs/commands.md
- Spec Kit `/speckit.analyze`: coverage of spec, plan and tasks against each other, not code. Swimm and Mintlify: drift between code and prose docs, for teams, paid. Serenity and Allure: need `.feature` files.
- Gaps (nothing exists):
  - live app vs spec;
  - tracing at scenario level;
  - "every commit belongs to a documented change";
  - PRD→spec drift.

**Test confidence and code health (M20, M21)**
- Vitest coverage (free, local, HTML report): shows which code ran, not whether it was checked. https://vitest.dev/guide/coverage
- Stryker mutation testing: plants bugs and reports how many the tests catch. Slow; run it on core logic only. Third-party sources.
- Playwright smoke suite: starts the app and clicks through the key journeys (docs not fetched).
- Qlty CLI (successor to Code Climate):
  - free, runs on Windows;
  - `qlty smells` (duplication, complexity) and `qlty metrics`.
  - BSL licence. https://docs.qlty.sh/cli/commands/smells
- knip: unused files, exports and dependencies; understands Next.js. https://knip.dev
- SonarQube Cloud: free up to 50k lines of private code; A–E grades and hours of debt; PM-friendly. https://www.sonarsource.com/blog/the-new-sonarqube-free-tier-is-here/
- CodeScene: best hotspot tool, but paid for private repos.
- ksimback/tech-debt-skill (MIT, Claude Code skill):
  - writes `TECH_DEBT_AUDIT.md` with a top 5, quick wins, and "looks bad but fine";
  - runs knip and npm audit.
  - https://github.com/ksimback/tech-debt-skill
- PR reviewers (CodeRabbit, Greptile) review diffs, not the whole repo.
- Gaps:
  - coverage and mutation scores don't prove the tests match the requirements;
  - there's no free hotspot tool (DIY idea: git churn × complexity);
  - AI audits give different results from run to run.

Pricing came mostly from aggregators that disagree; check the official pages before deciding.

**By-hand audit 2026-11-20 (Acme and a second test app; details in private/)**
- Runtime: about 10 minutes per project; 4 AI checks plus free tools.
- Both apps came out amber on every area. The tools found what the kit misses:
  - a critical advisory in the framework in both;
  - silent save failures and lost edits;
  - PRD and README claims gone stale;
  - a finished change that was never archived;
  - a test that fails only on Windows line endings.
- The title-match scenario check is unreliable both ways.
  - About 17–20% of "missing" scenarios are really untested.
  - Only about half of "named" matches point at the right test.
  - Fix: match within the capability's own tests, or tag tests with the scenario name.
- The free tools need setup for each project.
  - knip flags custom test runners as unused, and vendored skills as noise.
  - tsc needs `next typegen` first.
  - Coverage misses integration and browser tests.
- The best value came from the AI docs-alignment check (PRD → spec → code, commits outside any change) and from `tech-debt-skill` with tool output fed in.
