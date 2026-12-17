---
title: Screenshots in the workflow
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
prd: prds/screenshots-in-the-workflow.md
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
- Q1: All three pieces go into 2.2.0: the visual check with kept pictures, mockups while planning, and pictures on the docs page (user, 2026-12-17)
- Q2: Both stay. The visual check runs after apply and fixes layout mistakes. The browser check stays on request in /kit:verify, for clicking through flows. Both use the Playwright CLI (user, 2026-12-17)
- Q3: A quick local HTML page, opened on the user's computer and not kept. The planning text records the decision, not the picture (user, 2026-12-17)

## Open questions

