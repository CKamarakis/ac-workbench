---
title: Saving notes and ideas
---

## In short
`/kit:capture` saves an idea, note, link or screenshot as a Markdown file in your project's `knowledge/` folder, typed or dictated, in a few seconds.

## You use it when
- You have an idea or a call transcript you don't want to lose.
- You want to keep a link or an image with a few words about it.
- You want to tidy up: group notes into topics or archive old ones.

## Key points
- Capture only saves the note. When you want a PRD to take in new notes, you ask `/kit:prd`.
- You confirm the title before anything is written. An imported transcript keeps its text word for word.
- Archived notes move to `archive/` and are never deleted. A PRD that cites a moved note gets its link fixed.
- Kit skills never read anything under `archive/`. A `.txt` file in `notes/` isn't a note until you import it.

## How it works, roughly
A helper script picks the file name, date and folder and does the moves, so names and links are exact. Two notes with the same title on the same day get a `-2` suffix instead of overwriting each other.

## Why

- **Knowledge folder layout**: notes and PRDs are plain Markdown in the project's own repo, with no external service or quota. [[markdown-in-the-repo]]
- **Capture a note**: capture used to offer a PRD update after every note. It interrupted, and got noisy when one note touched several PRDs, so it was removed. You decide when a PRD takes in new notes.
- **Move and archive notes on request**: moves and link fixes are done by a script, not by the model, because file names and paths in PRDs must be exact.
