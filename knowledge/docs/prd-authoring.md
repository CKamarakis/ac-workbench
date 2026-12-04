---
title: Writing a PRD from your notes
---

## In short
`/kit:prd` turns the notes you pick into a PRD, a plain description of what to build and for whom. You edit it section by section, and when you plan a change, the plan starts from it.

## You use it when
- You have notes or an explore and want to write down what to build.
- You want to update a PRD, or split a big one into parts you build one at a time.
- You're about to plan a change and want it to start from your PRD.

## Key points
- The draft uses only the notes you pick. Anything else is marked as an assumption or an open question.
- Nothing changes without your yes, not even the status. When a change is archived, the kit asks whether the PRD is done or carries on in another change.
- A PRD can have parts, each with its own status and change.
- The plan records which version of the PRD it was made from, so the kit can tell you when the PRD changed after planning.

## How it works, roughly
PRDs are Markdown files in `knowledge/prds/`, with a status from Draft to Shipped (or Dropped). A small script reads and writes them one section at a time, so your own edits are never overwritten.

## Why

- **PRD format and status**: the PRD fields are read by the kit's own small reader, not a YAML library, so the kit needs nothing installed. Anything it can't read is reported, never guessed. [[zero-dependency-scripts]]
- **Update a PRD per section**: each section is written only if it still matches the version the change was proposed from, so your own edits are never overwritten. The script enforces it. It doesn't rely on the model being careful.
- **Ready PRD hands off to planning**: you can enter the flow at any step, so any status works and a Draft PRD gets a one-line note, never a stop. The `PRD: <path> @ <commit>` line sits in the proposal, so it survives the archive and lets `/kit:next` spot a PRD that changed after planning.
- **Status changes need the user**: one archived change doesn't mean the PRD is done. A PRD can be built over several changes, and a wrong "mark it Shipped" hid work still planned. A list of changes on the PRD was considered, but it can't know changes not yet proposed. [[prd-across-changes]]
- **PRDs ordered by most recent update**: for a committed file the kit uses the last commit time, not the file date, because a fresh clone gives every file the same date. Files with edits in progress use the file date.
- **PRD parts**: one big PRD built over several changes gave false "PRD changed after planning" warnings and had no status per slice. A part is recognised by its `part-of` line, not by its folder, so PRDs already sitting in subfolders keep their names.
- **Move a parent with parts**: you decide what happens to each unfinished part, because the right answer differs case by case. Moving them along silently was rejected.
