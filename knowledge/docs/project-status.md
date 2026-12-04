---
title: Where the project stands
---

## In short
`/kit:status` tells you in plain words what the project is, what's built, what's under way and what to pick up next. It's made for coming back to a project after time away.

## You use it when
- You open a project after days away and don't remember where you left off.
- You want to know what's built, what's waiting on you, or what to work on next.

## Key points
- It only reads. It never changes a file and keeps no record, so every run is fresh.
- It works without a roadmap. Then the next items come from Ready PRDs, and one line says `/kit:roadmap` can set the order.
- When two sources disagree, a "Doesn't match" list shows each one with its fix. It never picks a side.
- It ends with one line naming the item to work on and `/kit:next`, which tells you the step inside that item.

## How it works, roughly
A script reads each fact from the place that owns it: OpenSpec for what's built and under way, the roadmap for the order, PRDs and decision records for open questions, the loose ends file for leftovers. The skill turns those facts into words. Each section shows at most 5 rows and a "+N more" line.

## Why

- **Facts from their owners**: a script gathers the facts and the skill only words them, so no count or state is guessed and the report can be tested. "Built" comes only from specs and archived changes, because a PRD marked Shipped or a ticked roadmap task is a copy that can be wrong. Notes get one plain count line and no nudge, because you read them when you start an explore or a PRD, not as a to-do.
- **Mismatches shown, never resolved**: the fix stays with the command that owns the file (`/kit:roadmap`, `/kit:prd`, `/kit:loose-ends`). When a Building PRD's change is archived, status asks whether the PRD is done instead of saying "mark it Shipped". Without git, the "nothing under way" check is skipped, because a false "doesn't match" is worse than a missing one. [[prd-across-changes]]
- **Handoff to next**: status says which item, `/kit:next` says which step. Both treat "under way" as an active OpenSpec change, so they can't disagree about what you're working on.
