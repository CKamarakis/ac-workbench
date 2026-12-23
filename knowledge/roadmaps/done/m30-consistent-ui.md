---
id: M30
title: Consistent UI
status: done
notes:
  - notes/2026-12-18-design-system-for-consistent-ui-across-projects.md
prd:
  - prds/design-system-for-consistent-ui.md
  - prds/design-system-for-consistent-ui/component-page.md
changes:
  - design-system
  - component-page
  - impeccable-design-md
  - shortlist-and-storybook-pin
  - verify-not-code-setting
---

One project's UI stays consistent: one component per job, shared tokens, and no new copies

## Tasks

- [x] T1 Trial on a copy of Acme in ../temp: /impeccable document in merge mode, then extract on the color pickers; record copies found, look and behavior kept, tokens used (done 2026-12-19)
- [x] T2 PRD for /kit:design-system from the explore record (knowledge/explore/design-system.md) (done 2026-12-19)
- [x] T3 /kit:design-system first run: DESIGN.md created or merged, component list with files and variants, near-copies sorted by the user, file tidied, list of merges (done 2026-12-19)
- [x] T4 /kit:ready shows a reuse-first list; /kit:verify checks for new copies and hard-coded values (done 2026-12-19)
- [x] T5 Storybook trial on a copy of Acme: setup plus 10 components, descriptions read from DESIGN.md, dark mode, phone widths (done 2026-12-21, explore/design-system-page.md) (done 2026-12-21)
- [x] T6 PRD part: component page (prds/design-system-for-consistent-ui/component-page.md), Draft until Ready (done 2026-12-21)
- [x] T7 Build the component page: /kit:design-system sets up Storybook and writes the stories, components registered as you build, verify flags missing ones (done 2026-12-21)
- [x] T8 Trial the built skill on a fresh copy of Acme, then record Storybook's verdict in toolkit.yaml (done 2026-12-21)

## Notes

Now: Kit side built and archived (2.4.0): /kit:design-system, reuse first in ready, design check in verify. Next: the first run in Acme from an Acme session.
- 2026-12-23 Off-track fix, kit 2.6.2: the near-copy shortlist ignores popup props, and the component page installs the Storybook version the kit tested (OpenSpec shortlist-and-storybook-pin), from a design-system run on Acme
- 2026-12-23 Off-track fix, kit 2.6.3: a project setting (verify.not_code) keeps eval results from blocking the archive after verify (OpenSpec verify-not-code-setting)
