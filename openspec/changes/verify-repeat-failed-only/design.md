## Context

`reusable()` in `verify.mjs` answers for the whole run: one HARD test item means nothing is reused.

## Goals / Non-Goals

- Goal: a repeat after one failure costs only the script that failed.
- Not a goal: running scripts side by side, or making runs in different worktrees wait for each other. Both are left for later.

## Decisions

- **Decided per script.** The code must be the same and the record must be this machine's own, as before. Then only a `pass` under the same rule (required or optional) is reused.
- **A failed optional script runs again too.** The issue asks for every failed script. The cost is that a slow optional suite that keeps failing runs every time.
- **The first failure is a separate field on the row** (`failedFirst`). The result stays `pass`, because `/kit:health` and the change report read it.
- **The note stays until the code changes**, also through `--fresh`. A pass on a repeat doesn't prove the test is reliable.

## Risks / Trade-offs

- [A fix outside the code, such as a new `.env` value or a reinstall, isn't seen as a change] → The skill says to use `--fresh` then.
