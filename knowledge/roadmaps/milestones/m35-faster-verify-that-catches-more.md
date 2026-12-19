---
id: M35
title: Faster verify that catches more
status: active
prd:
  - prds/faster-verify-that-catches-more.md
changes:
  - faster-verify
branches:
  - m35-faster-verify
---

Verify runs the tests once per round, records reviews while they run, adds the type check, browser tests and build, and close reports a red CI, so a change is checked in about 10 minutes and fewer breaks reach main

## Tasks

- [x] T1 Record reviews, docs sync and scenario links without a new test run, and never let a later run wipe them (feedback: 22 changes ran verify 3 to 6 times) (done 2026-12-19)
- [x] T2 Add the type check, lint, browser tests and an optional build to the web-ui test policy when the project has the script (done 2026-12-19)
- [x] T3 /kit:close reads the CI result for the pushed commit and says when it is red (done 2026-12-19)
- [x] T4 Run /security-review only when a change touches login, data, uploads or the API (no finding acted on in 14 runs) (done 2026-12-19)
- [x] T5 When the user says fix all, every finding and loose end is fixed or named with a reason before verify runs again, checked against the list (partial fixes like 3 of 4 cause extra verify rounds) (done 2026-12-19)
- [x] T6 A bug fix starts with a test that fails on the old code (from Superpowers' test-first, dropped 2026-12-19) (done 2026-12-19)
- [x] T7 On big or risky changes, the spec reviewer checks each task group during apply, replacing the subagents safeguard and its Superpowers wiring in ready and the routing rule (done 2026-12-19)

## Notes
