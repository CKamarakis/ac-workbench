---
title: Check a plan before building it
---

## In short
`/kit:ready` reads a planned change before the build and finds what's still undecided: missing cases, places where the PRD and the specs disagree, and new tools. It asks you about them all at once, writes your answers into the plan, and suggests safeguards for the build based on how risky the change is.

## You use it when
- Planning is done and you want to know whether the change is ready to build.
- `/kit:next` suggests it before `/openspec-apply-change`.

## Key points
- It only warns. You can always start the build, and anything you put off as "Later" comes back in `/kit:next`, `/kit:verify` and at archive.
- It rates the change on reach, undo and safety, and recommends safeguards such as a worktree, a review against the spec or your OK before merge. You can change any of them.
- In a web app, it also checks each screen's empty, loading, error and permission states, and can suggest a UI review.
- Decisions left open can still be answered after the change is archived.

## How it works, roughly
`/kit:ready` reads a planned change the way the builder will and lists gaps, differences, points to confirm and new tools, asked in one batch. Answers, and items put off as "Later", go into the change's `decisions.md`, which only a script writes.

## Why

- **Readiness never blocks**: you decide when to build. Anything put off comes back in `/kit:next`, `/kit:verify` and at archive instead of stopping the build.
- **Decision record**: one record is shared by `/kit:ready`, the docs sync, `/kit:next` and the archive gate. Its data block is the source and the table is re-rendered on every write, so it is edited only through the script.
- **Safeguards picked per change**: this replaced choosing between OpenSpec and SuperSpec by matching words, which couldn't be trusted, and SuperSpec cost about five times more in one side-by-side test. The agent rates each dimension with a reason instead of a scored formula, because nothing showed that weights predict bugs. That is also why a single word in the plan never changes a rating.
- **Worktree needs a committed plan**: a worktree starts from the last commit. In a test on Acme the plan wasn't committed, so the build couldn't see it and the user had to skip the worktree.
