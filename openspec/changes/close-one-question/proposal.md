## Why

At the end of a change the user answers several questions: the OK before merge, close, "is the PRD done?" and "is the milestone done?" (issue #6). Close joins merge, push and worktree removal into one, but asks again for what the OK already covered, and the PRD and milestone come up later in `/kit:next`.

## What Changes

- Close's one question also covers marking the PRD as Shipped and the milestone as done, when they apply. The user can leave either out.
- On high-risk changes the OK before merge names the same steps. After a yes there, close goes on without asking again.
- Close asks again when the code changed since the OK, and about any step the OK didn't name.
- Without a PRD or a roadmap, the question stays as it is. A release is never part of it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `change-close`: the one question covers the PRD and the milestone, and an earlier OK counts.
- `quality-gates`: the OK before merge names what follows.

## Impact

`close.mjs`, a small `agreement.mjs`, the after-archive message, the close and verify skills, their tests and evals.
