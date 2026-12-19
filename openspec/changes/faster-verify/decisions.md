# Decisions: faster-verify

Written by the kit (`decisions.mjs`); edits to this table are overwritten.

open: 0
readiness check: 2026-12-19 at 1c187b7 (2 items)

| Id | Kind | Question or finding | From | Options | Status | Answer | Written to | Dates |
|---|---|---|---|---|---|---|---|---|
| D1 | confirm | Task 2.2 reads Acme's package.json script names (names only, read-only) to set the web-ui policy names. OK? | openspec/changes/faster-verify/tasks.md:2.2 | **Read names only** (recommended) / Use common names without looking / Later | decided | Read names only | openspec/changes/faster-verify/tasks.md | opened 2026-12-19, decided 2026-12-19 |
| D2 | gap | The Safeguards requirement is over the 500-character limit, so openspec validate --strict fails. Split it in this change? | openspec/changes/faster-verify/specs/build-readiness/spec.md:3 | **Split it here** (recommended) / Leave the warning / Later | decided | Split it here | openspec/changes/faster-verify/specs/build-readiness/spec.md | opened 2026-12-19, decided 2026-12-19 |

<!-- kit-decisions-data {"change":"faster-verify","next":3,"items":[{"id":"D1","kind":"confirm","text":"Task 2.2 reads Acme's package.json script names (names only, read-only) to set the web-ui policy names. OK?","from":"openspec/changes/faster-verify/tasks.md:2.2","status":"decided","dates":{"opened":"2026-12-19","decided":"2026-12-19"},"options":["Read names only","Use common names without looking","Later"],"recommended":"Read names only","answer":"Read names only","written":"openspec/changes/faster-verify/tasks.md"},{"id":"D2","kind":"gap","text":"The Safeguards requirement is over the 500-character limit, so openspec validate --strict fails. Split it in this change?","from":"openspec/changes/faster-verify/specs/build-readiness/spec.md:3","status":"decided","dates":{"opened":"2026-12-19","decided":"2026-12-19"},"options":["Split it here","Leave the warning","Later"],"recommended":"Split it here","answer":"Split it here","written":"openspec/changes/faster-verify/specs/build-readiness/spec.md"}],"readyAt":{"date":"2026-12-19","commit":"1c187b7","items":2}} -->
