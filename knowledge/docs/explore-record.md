---
title: A record of what an explore decided
---

## In short
When an explore ends, the kit saves the notes you read, what you decided and what's still open in `knowledge/explore/`. A PRD can then be written from those decisions instead of from the chat.

## You use it when
- An explore with `/openspec-explore` decided something or left questions open.
- You come back later and want to see what's still open.
- You're about to write a PRD and want it to start from what you decided.

## Key points
- It's saved without asking, and the agent shows you what it wrote. Say you don't want it, and that save is removed.
- The record only grows. An answered question becomes a decision. Once a PRD is written from it, the record is closed.
- When you start `/kit:prd`, `/openspec-propose` or `/kit:next`, the agent gets a reminder to save an unsaved record first. It never blocks you.
- Nothing is saved when an explore settled nothing.

## How it works, roughly
The record's state (still exploring, ready for a PRD, or in a PRD) is worked out from its content each time. To undo the last save, the earlier version is kept inside the record itself, so nothing is left in other folders.

## Why

- **Explore record file**: the state is never stored, because a stored state could drift from the decisions and questions it describes. The record is plain Markdown like notes and PRDs, so you can read it in any editor before a PRD. [[markdown-in-the-repo]]
- **Saved at the end of an explore**: this is a deliberate exception to "nothing is written without your yes" (user, 2026-10-17). The record only grows, and nothing depends on it until a PRD is written from it.
- **Reminder when the next stage starts**: Claude Code has no "explore ended" moment to hook into, so starting the next step is the clearest signal. A reminder after every reply was rejected because it would fire far too often.
