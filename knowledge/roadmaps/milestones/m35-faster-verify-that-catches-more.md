---
id: M35
title: Faster verify that catches more
status: planned
---

Verify runs the tests once per round, records reviews while they run, adds the type check, browser tests and build, and close reports a red CI, so a change is checked in about 10 minutes and fewer breaks reach main

## Tasks

- [ ] T1 Record reviews, docs sync and scenario links without a new test run, and never let a later run wipe them (feedback: 22 changes ran verify 3 to 6 times)
- [ ] T2 Add the type check, lint, browser tests and an optional build to the web-ui test policy when the project has the script
- [ ] T3 /kit:close reads the CI result for the pushed commit and says when it is red
- [ ] T4 Run /security-review only when a change touches login, data, uploads or the API (no finding acted on in 14 runs)
- [ ] T5 When the user says fix all, every finding and loose end is fixed or named with a reason before verify runs again, checked against the list (partial fixes like 3 of 4 cause extra verify rounds)

## Notes
