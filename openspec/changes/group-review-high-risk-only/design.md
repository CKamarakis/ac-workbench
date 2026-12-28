## Context

The cut-off of 5 task groups came with kit 2.5.0 as a first guess, to be tuned on real changes. Evidence so far: two Acme builds on 2026-12-26 (5 agents, the last 213k tokens, and 3 agents, 81k tokens). It is thin, but it points the same way as the reasoning: many groups means a long change, not a risky one.

## Goals / Non-Goals

- Goal: big but safe changes no longer pay for a review per group.
- Not a goal: changing what the group review does, or the review against the spec at verify.

## Decisions

- **High risk keeps the group review.** In `offer-close-after-archive` (kit 2.8.0) it found real problems early, before later groups built on them.
- **The count is removed, not raised.** A higher number would be another guess.
- **No single review at the end instead.** Verify already reviews the change against its spec when any rating is medium or high.

## Risks / Trade-offs

- [A long low-risk change drifts from its spec early on] → The scenario check at verify still runs, and the user can choose the group review by hand.
