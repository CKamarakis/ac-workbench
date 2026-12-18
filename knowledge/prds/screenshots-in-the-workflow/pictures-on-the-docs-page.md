---
title: Pictures on the docs page
status: Shipped
part-of: screenshots-in-the-workflow
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
change: docs-page-pictures
---

<!-- One part of a bigger PRD. The parent holds Problem, Users, Goals and Out of scope; this part holds only what one change builds. Keep it short. -->

## Scope

Showing kept pictures on the docs page, per feature (spec). It needs pictures kept by the visual check part. The other parts cover the check and mockups.

## Requirements

### Pictures on the docs page
- A change's kept pictures belong to every spec the change touched. No extra question is asked.
- Given a feature (spec) with kept pictures, when the docs page is built, then the feature shows its newest pictures, with links to the older ones from earlier changes.
- Given a feature with no kept pictures, when the docs page is built, then it looks as it does today, with no empty space.

## Done when

- A docs build on a test project with kept pictures shows the newest per feature, with links to older ones.
- A feature without pictures looks as it does today.
- `npm test` and `npm run smoke` pass.

## Open questions

- None.
