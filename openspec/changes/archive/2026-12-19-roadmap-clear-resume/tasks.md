## 1. Clear the resume note

- [x] 1.1 `roadmap.mjs`: a helper that removes the `Resume:` line under `## Notes` only (shared with `withResume`)
- [x] 1.2 `setStatus`: clear the note when a milestone that isn't active becomes active
- [x] 1.3 `decide --switch-to`: clear the note on the milestone switched to
- [x] 1.4 Tests: status to active clears it, a switch clears it on the target, pausing keeps it, a `Resume:` line outside Notes stays

## 2. Verify findings

- [x] 2.1 C1: return the removed note and print it once, and `/kit:roadmap` shows it when a milestone starts
- [x] 2.2 C2: remove every `Resume:` line under Notes and skip lines inside comments, as the parser does
