---
title: Screenshots in the workflow
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
---

# Screenshots in the workflow

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Offer pictures only when the work is visual, or when Claude is unsure. Say nothing for backend or internal work. Always optional, and the user can ask at any time.
- Apply asks one question at the start for visual work: with a visual check or without.
- When the check finds problems, Claude fixes the clear mistakes (overlaps, broken layouts, anything that doesn't match the spec), asks about matters of taste, then shows the user the final pictures and what it fixed.
- History and map come from the same pictures: each change keeps its own in its archive folder, and the docs page shows the newest per feature with links to older ones.
- Planned for kit 2.2.0, after 2.1.0 ships.
- Suggested default, not objected to: the order is build, look, fix, then verify, so fixes don't force a second verify run.
- Suggested default, not objected to: keep 1 to 3 small pictures per change (about 50 KB each, measured on Acme), chosen at archive before anything is committed, because git keeps deleted pictures in its history. Working screenshots are never committed.
- Suggested default, not objected to: the user sees each picture before it's committed, in case it shows real names or data.
- Suggested default, not objected to: the results are shown on one local page with desktop and phone pictures, captions and the list of fixes. Nothing is published online.
- Suggested default, not objected to: old changes aren't filled in with pictures.
- Suggested default, not objected to: build it in three pieces: the visual check with kept pictures, then mockups while planning, then pictures on the docs page.

## Open questions

- Q1 Do all three pieces go into 2.2.0, or only the visual check first?
- Q2 Does the new visual check replace the browser check in /kit:verify, or do both stay?
- Q3 What form does a planning mockup take (quick HTML page, image or sketch), and is it ever kept?

<!-- kit-explore-undo {"new":true} -->
