---
title: Design system component page
sources:
  - notes/2026-12-18-design-system-for-consistent-ui-across-projects.md
prd: prds/design-system-for-consistent-ui/component-page.md
---

# Design system component page

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Need: a visual page of the components, like Material or Bootstrap docs, used while building to see which components already exist (user, 2026-12-21)
- Follow the standard, don't invent one. In 5 leading systems read (shadcn/ui, GOV.UK, Carbon, Storybook autodocs, Bootstrap; Material 3 and Polaris didn't load): one-line summary, live example per variant, code shown or copyable, sizes and states as examples, a props table, inline accessibility notes, a site-wide light and dark switch
- Impeccable's Design System Panel (live mode, a side panel) shows hand-written HTML copies from .impeccable/design.json, not the real components, so it can drift: not the page
- Storybook reopened (it was Out in the design-system PRD as too heavy): it's the standard tool, autodocs is the standard page, and Storybook 11 ships AI skills (write-stories, test-stories) so Claude writes the stories (user, 2026-12-21)
- Ladle rejected from its own docs and repo: no autodocs page, no CSF 3, an open Tailwind 4 bug, last release Nov 2025 (year inferred)
- Nothing written twice: each docs page reads its description from the component's DESIGN.md section at build time (Vite ?raw import, a 15-line helper that fails loudly on a renamed heading). Proven in the trial (user, 2026-12-21)
- Phone: a proper layout and each component viewable at phone widths. Proven: Storybook has its own phone layout (checked at 390 px) and iPhone viewports
- Host privately for now (user, 2026-12-21)
- Folded into M30 as an update, not a new milestone (user, 2026-12-21)
- Trial on a copy of Acme (Next 16, React 19, Tailwind, shadcn): Storybook 11.0.7 nextjs-vite, 10 components, 29 stories, all story tests pass, static build works, Acme's 4,137 unit tests still pass. 114,168 tokens, 37 tool calls, about 8 minutes for setup plus 10 components
- A kit skill must handle: fonts set by next/font in the root layout (stories passed while showing the wrong font), waits for animated popups in tests, a ?raw type declaration, titles from DESIGN.md not lowercase file names, and the install's edits to vitest.config.mts, AGENTS.md and .gitignore plus 6 skills in two folders

## Open questions

- Q1 Where to host privately (Vercel with protection, Chromatic, or local only)? Chromatic's free-tier limits weren't on its docs page
- Q2 Token cost of one new component after setup (estimate: much less than the first run, not measured)
- Q3 Should the accessibility check fail /kit:verify for design-system stories, and in dark mode too (the trial tested light only)?
- Q4 How the kit keeps stories in step with DESIGN.md: a missing story for a DESIGN.md component, a story for a component no longer listed
