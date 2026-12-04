---
title: Things left behind while building
---

## In short
`/kit:loose-ends` keeps one list of the things you put aside while building: a check that belongs elsewhere, friction you worked around, debt, a review finding you kept, cleanup, an idea out of scope. The important ones and the ones that block work show up when they matter.

## You use it when
- A step ends (apply, verify, archive or a long chat) and something was put aside.
- You want to see what's left, mark something important, or close it.
- The list has grown and you want a cleanup or an analysis.

## Key points
- At the end of a step the agent offers what it collected in one numbered list and asks once. If nothing was put aside, it doesn't ask.
- Nothing is added, marked or closed without your yes.
- Items have no rank or due date. They're sorted by importance and by what they block, never by age.
- `/kit:status` shows the important and blocking ones as rows and the rest as counts. Kept findings marked "accepted" never show there.

## How it works, roughly
Everything lives in `knowledge/loose-ends.md`, a readable table written only by a script. Items get IDs like `L1` that are never reused. Closed items stay in the file but only appear in the analysis.

## Why

- **Loose ends file**: the kit already had owners for what you build, what you want and the order, but nothing owned "noticed while doing something else". So those things landed in chat or old notes where status and next couldn't see them. One file with a table beats one file per item, since about 40 a week would mean hundreds of tiny files.
- **One batch at the end of a step**: one question per step keeps the cost low. The rule lives in the kit's routing block because the kit can't edit OpenSpec's own skills. A hook was turned down because it would ask after every reply, not at the end of a step.
- **Seen again**: something that keeps coming back is the best sign that it matters. Adding it again as a new item would hide that.
- **Importance**: an "accepted" item can't be marked important, so "nothing to do" keeps meaning nothing to do.
