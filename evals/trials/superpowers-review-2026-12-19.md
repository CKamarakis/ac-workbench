# Superpowers review: keep or drop (2026-12-19)

Verdict: **dropped**. The kit takes over its two useful ideas in M35.

## Evidence

- **Use on Acme (2026-11-13 to 2026-12-19):** `/kit:ready` chose the subagent build in 2 of 66 changes. The transcripts show 0 Superpowers skill runs. The ready rule only offered subagents when tasks were independent and too long for one context.
- **Test-first was never wired.** The registry said the kit calls `test-driven-development` when a safeguard chooses test-first, but no such safeguard exists in `ready.mjs`.
- **Earlier A/B (2026-10-01, `workflow-ab.md`):** same correct result, about 5x the cost and 4x the time. It was one small, fully specified task, so value on big changes stayed untested.
- **Upstream (checked 2026-12-19):** v7.1.0 (2026-12-11). Subagent build runs one fresh agent per task with one review per task, plus a final branch review. The author says v6 is "up to 60% cheaper" than before, and still calls it "slower than building without it" and "expensive" (blog.fsck.com, 2026-06-15). There are no independent cost studies.
- **Overlap with the kit:**
  - Worktrees: Superpowers uses `.worktrees/`, the kit uses `.claude/worktrees/`. Worktrees are already the main friction on Acme.
  - Verification: `/kit:verify`.
  - Planning: OpenSpec. Its brainstorm and plan skills were already skipped.
- **Standing cost:** its SessionStart hook adds a long skill-first message to every session in a project where it's on. Not measured in tokens.

## What the kit reuses (M35)

- A bug fix starts with a test that fails on the old code. On Acme, 6 bugs came back after fixes with no failing test first.
- On big or risky changes, the kit's spec reviewer checks each task group during apply, so bugs get fixed before verify. The spec reviewer was the best bug-finder in the Acme transcript review.

## Revisit when

Long unattended builds (M26 T2) start. Superpowers is built for builds that run with no one watching.
