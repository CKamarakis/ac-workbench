---
id: M20
title: Test confidence
status: planned
notes:
  - notes/2026-11-20-project-health-docs-match-the-build-tests-cover-it-code-qual.md
  - notes/2026-11-20-research-tools-for-docs-drift-spec-to-test-tracing-and-code.md
---

Every spec scenario traced to a real test, and one command that runs everything (unit, smoke, browser) and says whether we're good

## Tasks

- [ ] T1 Explore: research existing tools first (2026-11-20 research), then a by-hand run on the user's projects, before building anything
- [ ] T2 Evals run the cases that need Claude (47 waiting on 2026-12-07): claude -p in our own runner, since claude plugin eval refuses Bash on native Windows. Trial about 20 cases first and record the tokens
- [ ] T3 Judged cases can pass: one pass/fail question per judge call, an Unknown answer, planted mistakes, a pass mark set before the run, and about 30 results labelled by the user to check the judge
- [ ] T4 Rerun the judged evals when the Claude model changes

## Notes
