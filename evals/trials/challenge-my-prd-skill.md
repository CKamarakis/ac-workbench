# Trial: /kit:prd evidence check, fresh review and earlier version (challenge-my-prd tasks 2.1, 3.2, 3.4)

- **Date:** 2026-12-16, Windows 11, Claude Code, OpenSpec 2.4.1.
- **How:** throwaway projects in `../temp`, each a git repo with `.claude/kit.json`. `claude -p "<prompt>" --plugin-dir <worktree>/plugins/kit --output-format json --setting-sources project --allowedTools "Bash(node:*)" Read Write Glob Grep Agent`. `claude -p` has no question dialogs, so the prompt asks for questions in plain text, and each answer is a new turn with `--resume <session>`.
- **Failure:** made real by `--disallowedTools Agent`, so the reviewer can't start.
- **Tokens:** 2.85M in (mostly cached) and 39k out over 17 turns. A fresh draft is the heaviest turn (about 410k to 450k in). A review turn is about 80k to 150k in for the main session, plus about 13k in and 1 to 2.5k out for the reviewer.

## Results

| Scenario | Trial | Result |
|---|---|---|
| No evidence in the notes | A, draft from an idea-only note | Pass. Problem, Users and Evidence `weak`, the reason says nothing shows anyone has the problem, three choices offered for each |
| User goes on | A, answer "move on" to all | Pass. File hash unchanged, and it doesn't ask again in the session |
| The user's own experience counts | B, draft from a first-hand note | Pass after a fix. First run rated evidence `ok` but said "your note". The skill now asks for the file name, and a rerun named `notes/2026-12-05-lost-orders.md` |
| Offered before Ready | C, "mark it Ready" | Pass. Offered once before the status question, with the token warning |
| Some kept | C, keep 2 of 7 | Pass. Open questions gained 2, nothing else changed, now-or-later asked |
| Requirements change after a review | C, answer changes Requirements | Pass. `archive/prds/shared-list-before-review-2026-12-16.md` written first, with the PRD as it was and all 7 findings marked kept or dropped |
| Second big change in the same review | C, the next answer changes Scope | Pass. No second copy |
| Copy is not listed as a PRD | C, `list` afterwards | Pass. Only `prds/shared-list.md` listed |
| Asked for directly | D, "challenge this PRD" | Pass. Ran with no question. The Agent call had only the two file paths |
| None kept | D, "none" | Pass. No file changed |
| Only open questions change | D, second review, answer goes into Risks | Pass. No copy saved |
| Declined | F, "mark it Ready", then "No" | Pass. No reviewer ran, status Ready. The offer said "No" also sets Ready, so one answer covered both |
| Reviewer fails once | E, Agent blocked | Pass after a fix. First run said it failed and Ready is still possible, but offered no retry (it expected the same failure) and suggested another way to run it. The skill now says to always offer one retry and to suggest no other way. Rerun offered the retry |
| Second failure | E, retry | Pass. No third try, went to the status question, said the PRD was not reviewed |

## Notes

- In trial C, the main session pointed out two holes itself before offering the review. Harmless, but it costs a few tokens.
- In trial D, the reviewer caught a wrong number in the control PRD on its own (381 of 412 counts abandoned checkouts as paid).
