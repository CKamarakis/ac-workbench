## Context

A track is kept per worktree. Git already lists every worktree, and each one's files can be read from the others on the same computer.

## Goals / Non-Goals

- Goal: the three questions (who builds what, who waits, who tests) answered with nothing to keep up to date by hand.
- Not a goal: telling whether a session is still open, messages between sessions, or test runs outside `/kit:verify` or in other projects.

## Decisions

- **Builds are read from the worktrees, not from a list.** A list goes stale when a session ends. A worktree holds every change main has, so it counts as building one only when it is named after it, has it while main doesn't, or has more tasks done than main.
- **Waiting is a line in the proposal**, committed with the plan. It can't get lost, and other people see it too.
- **Merged means archived in the main checkout**, and not active there again under the same name.
- **A test run leaves one file in the git folder**, `kit-tests/<process id>.json`, removed when it ends. A file whose process is gone, or that is over a day old, doesn't count. So a crash never blocks anyone.
- **Waiting is offered, never forced.** `run --wait` waits for runs that are going and for those that asked to wait earlier, for an hour at most, and then starts.

## Risks / Trade-offs

- [Windows gives a stopped run's process number to another program] → The run looks alive for up to a day. The user can still start at once, and a wait ends after an hour.
