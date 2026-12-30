## Context

`question()` in `close.mjs` knows merge, push and worktree removal. `verify.mjs ok` saves only a date and a note.

## Goals / Non-Goals

- Goal: one yes finishes a change, and nothing happens that the yes didn't name.
- Not a goal: ticking tasks, the report and the pictures. They go into the commit before the question.
- Not a goal: marking a parent PRD as Shipped when its last part is done, or anything about releases.

## Decisions

- **Every step has a key** (such as `push:main>origin/main`). The question and the OK use the same list, so a different branch or remote is a different step.
- **`close.mjs ok` saves the OK**, not `verify.mjs ok`: the steps come from close, and verify can't import close without a cycle. It also records the OK in the report. It takes the ID printed with the question, so a question that changed since it was shown is refused.
- **Saved in the git folder, on this computer only.** A committed file could give an OK in the user's name.
- **The OK counts only while** the change is archived, verify passed and the branch to merge or push holds the approved code, committed. The fingerprint covers the whole repository but the plan, the knowledge folder, `.claude/kit.json` and `.gitignore`, so a changed hook also cancels it. A linked `node_modules` is left out. The question's id holds the fingerprint too, so a yes never covers code that came after the question. When the merge isn't covered, nothing is.
- **A PRD is offered** when it is Building, linked to this archived change, and no other active change is planned from it. A milestone when it links this change, has no open task and no other active change.
- **Marks are written after the yes**, in one small commit before the merge. On a no they stay as they were.

## Risks / Trade-offs

- [A PRD continues in another change that isn't planned yet] → The question names it, and the user can leave it out.
