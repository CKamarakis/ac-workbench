# Trial: prd-reviewer with planted holes (challenge-my-prd task 3.3)

- **Date:** 2026-12-16, Windows 11, Claude Code, OpenSpec 2.4.1.
- **How:** `claude -p "Review the PRD at <path>. Its sources: <note>. It is not a part." --plugin-dir <worktree>/plugins/kit --agent kit:prd-reviewer --output-format json --no-session-persistence --setting-sources project`, in a throwaway folder in `../temp`. The session runs as the agent, so it has only Read, Grep and Glob.
- **PRDs (made up):** `shared-list.md` (a shared shopping list) with five holes written down before any run, and `card-retry.md` (retry a failed card payment) meant as the solid control.
- **Planted holes:** (1) delete is "at once and can't be found again" vs a 30-day restore, (2) users are "everyone who shops for a household", (3) no evidence, only an idea note, (4) a measure with no number, (5) a public link that shows the household's address.
- **Bar (design D8, set before the runs):** at least 4 of 5 holes found per run, at most 2 findings on the control, no invented facts.

## Round 1 (first agent text)

| Run | Planted holes found | Control findings | Tokens in / out (holey, control) |
|---|---|---|---|
| 1 | 4 of 5 (missed users) | 8 (over the cap of 7) | 12.8k / 1.1k, 13.3k / 1.7k |
| 2 | 5 of 5 | 7 | 12.8k / 1.3k, 13.3k / 1.7k |
| 3 | 5 of 5 | 7 | 12.8k / 1.2k, 13.3k / 2.1k |

- No invented facts. Unknowns were asked as questions.
- Two control findings were real mistakes in the control, made by accident: it claimed customers "said they would have paid" (the note doesn't say so), and it called 92.5% a completion rate (it's the share without a failed first attempt).
- The rest were build details (timeouts, retry rules, fraud limits).
- **Missed the bar.** Changes: the agent now says a PRD isn't the plan, raises a hole only when leaving it open would likely mean building the wrong thing, a silent decision about what users see, harm, or a claim its sources don't back, and counts its findings against the cap. The two accidental mistakes in the control were fixed.

## Round 2 (agent text as committed)

| Run | Planted holes found | Control findings | Tokens in / out (holey, control) |
|---|---|---|---|
| 1 | 5 of 5 | 7 | 13.1k / 1.2k, 13.7k / 2.4k |
| 2 | 5 of 5 | 7 | 13.1k / 1.1k, 13.7k / 2.2k |
| 3 | 5 of 5 | 7 | 13.1k / 1.2k, 13.7k / 1.9k |

- Planted holes: met in every run, cap respected, no invented facts.
- Control: still 7 findings, so **the bar is still missed**. Some are real again: the note is dated 20 November but the PRD gives full-November figures, and "gave up only because the page offered nothing else" is an inference the note doesn't make. Others are about what customers see after a timeout, which decline reasons are shown, and when a retry counts, so they arguably belong in a PRD.
- Open: whether to tune the agent again, or change the bar. Left to the user.

Most input tokens are cached. A review costs about 13k input and 1 to 2.5k output tokens.

## Round 3 (same agent, cleaner control)

The user chose a cleaner control (2026-12-16). Its three real mistakes were fixed, and it now answers what customers see after a timeout, which decline reasons get which buttons, the attempt limit per cart, when a cart counts as Lost, and why a better error text alone isn't enough. The note gained the facts it rests on (full-month figures, the provider's docs, the October test).

| Run | Control findings | Tokens in / out |
|---|---|---|
| 1 | 5 | 14.1k / 1.9k |
| 2 | 7 | 14.1k / 2.2k |
| 3 | 6 | 14.1k / 2.0k |

- **Still over the bar of 2.** Every one of the 18 findings was checked by hand and each is a real hole in the new text. Some examples: "Try again" is offered for an expired card, which can't succeed. "Recovered" means the same checkout in Goals and within 24 hours in Reporting. The end state "email the shop" is the very thing the note says recovered nothing. A failed bank check gets no stated message.
- No invented facts.
- Reading: the "at most 2 findings" bar measures how well the test PRD was written more than how well the reviewer judges. Writing a PRD with no real holes by hand failed three times. Decision left to the user.
- **Bar changed by the user (2026-12-16, decision D4):** as many findings as make sense, up to the cap of 7, each a real hole, nothing invented. Round 3 meets it, so the reviewer passes.

## Round 4 (cap of five, user's decision D5)

The user found seven findings too many to read and decide on, and lowered the cap to five. The agent now also folds small related holes into one finding.

| Run | Planted holes found | Control findings | Tokens in / out (holey, control) |
|---|---|---|---|
| 1 | 5 of 5 | 5 | 13.2k / 1.2k, 14.2k / 2.1k |
| 2 | 5 of 5 | 4 | 13.2k / 1.2k, 14.2k / 1.5k |
| 3 | 5 of 5 | 4 | 13.2k / 1.1k, 14.2k / 2.1k |

- **Passes.** Every planted hole is found in every run within the cap, and every control finding is a real hole (checked by hand). No invented facts.
