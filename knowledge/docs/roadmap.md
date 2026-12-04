---
title: The project's goals in order
---

## In short
`/kit:roadmap` keeps an optional roadmap: your goals in order, one file per milestone, what's left, what you're on now and the decisions waiting on you. It shows it all back as a short report.

## You use it when
- You want to see the plan, what's left, or what's waiting on your decision.
- You add, reorder, start, pause or finish a goal, or tick a task.
- You have two features in flight and need to choose which one to continue.

## Key points
- Nothing is written without your yes, and only you change the order or the scope.
- The check only warns. It never blocks a step, a release included.
- A milestone can carry a checkpoint. When it's reached, the kit shows both tracks side by side and asks once: continue or switch. It never switches on its own.
- When you pause or switch away, it offers a one-line resume note so you know where you stopped.

## How it works, roughly
The roadmap lives in `knowledge/roadmaps/`: `roadmap.md` (north star, order, Now, Waiting on you), one file per milestone, a `done/` folder and a drift log that is only ever added to. One script does every write and runs the check after it.

## Why

- **Roadmap layout**: the roadmap used to be one freehand file that grew to 36 KB in 18 days, with a stale "current position" and tasks no script could read. One file per milestone, written only by a script, keeps the shape fixed. A hidden data copy or one big YAML file was turned down: a second copy goes out of sync, and one big file conflicts when work runs in parallel.
- **Stale Now and unplanned work**: Now counts as out of date only after an archive or a merge, the moments it should change. Flagging it after every commit would nag. Branches aren't checked because short-lived ones would be noise.
- **Drop or edit a task**: a dropped task keeps its line and number, so the milestone file still shows what was planned and the number is never reused.
- **Edit a milestone**: renaming keeps the ID and the file name, so links and git history keep working. The ID is the key and the title is just a label.
- **Checkpoint reached**: whether a checkpoint is reached is worked out each time, never stored. So there is no second copy to fall out of sync, and unticking the task makes it not reached again.
- **Tick date**: ticking records the date so "last done" is the task you actually did last, not a guess from its number.
