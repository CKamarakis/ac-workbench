---
title: A page that shows what's built and why
---

## In short
`/kit:docs` builds one page for your project that shows what each part does, why it was built that way, and what's still undecided. It works offline and is rebuilt from your specs and notes at no token cost.

## You use it when
- You want to see what the project does today, in one place.
- You wonder why something works the way it does, or what's still undecided.
- You want to read back what a change did, on the Reports tab.

## Key points
- It's optional. Nothing docs-related happens until you run `/kit:docs` once.
- The agent drafts the notes the page is missing and writes each one only on your yes. With more than 3 to write, it asks once and you check the files with `git diff`.
- The page has two tabs, Capabilities and Reports, each with its own search. A report links to the capabilities its change touched, and a capability's history links to its reports.
- A decision put off stays on the page as "undecided", even after its change is archived.

## How it works, roughly
A script rebuilds one offline page from the specs, archived changes, decision records, kept reports and these notes, at no token cost. `/kit:docs` only drafts what the specs don't hold, and writes it on your yes.

## Why

- **Living docs are optional**: small or one-day projects don't need a page. Nothing docs-related happens until `/kit:docs` creates `knowledge/docs/`.
- **Draft notes on a yes**: the why is your reasoning. The agent only proposes it and never invents a reason the sources don't give.
- **Open decisions on the page**: a decision put off stays visible, even after its change is archived, so Later doesn't quietly become never.
- **One yes for a big batch**: on a real project with history, `/kit:docs` drafted about 29 notes and cards and asked about each one. The drafts were good, but 29 questions were too many. Now one question covers the batch, and you review the written files with `git diff` instead.
