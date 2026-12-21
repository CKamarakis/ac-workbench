# Proposal

PRD: knowledge/prds/design-system-for-consistent-ui/component-page.md @ e961dbf
PRD parent: knowledge/prds/design-system-for-consistent-ui.md @ e961dbf

Milestone: M30 (T7)

## Why

DESIGN.md lists the components in words, for the agent. A person building the app can't see what already exists, so they guess. Leading design systems publish a page per component with live examples (shadcn/ui, GOV.UK, Carbon, Bootstrap, Storybook autodocs), and Storybook is the standard tool for it. The trial on a copy of Acme showed Storybook 11 works with the kit's rules: descriptions read from DESIGN.md, dark mode, phone widths, existing tests untouched (`evals/trials/storybook-trial.md`, `knowledge/explore/design-system-page.md`).

## What Changes

- **`/kit:design-system` offers the component page.** On a yes it installs Storybook (`nextjs-vite`, docs, accessibility, tests, themes), shows every file it changed, and writes one story file per DESIGN.md component with Storybook's own AI skills. A second run only adds missing stories, and never overwrites one.
- **Nothing written twice.** Each docs page reads its description from the component's DESIGN.md section when it builds, through a small helper the kit ships. A renamed heading shows a note on the page, never a failed build.
- **The app's look.** Fonts set by the app's root layout, and its dark mode class, are wired into Storybook, and a story test fails if the font is wrong.
- **Phone.** Any example can be shown at phone width from the desktop page, and the site works on a phone-sized screen. No server is added.
- **Registered as you build.** `/kit:ready` names the new components a UI change will add, for the user to confirm. `/kit:verify` lists every component the change added or changed, including unplanned ones, and asks in one batch: register it (DESIGN.md entry and story) or keep it local.
- **A new script command,** `design-system.mjs stories`, matches DESIGN.md entries with story files, so skills and verify get the gaps without guessing.
- Kit 2.6.0.

```
 /kit:design-system --(yes)--> install Storybook --> stories per DESIGN.md entry
                                                        |  description <- DESIGN.md (?raw)
 /kit:ready  --> new components named, user confirms -->|
 build       --> registers the confirmed ones ----------+
 /kit:verify --> every added or changed component:
                   registered      -> entry and story up to date?
                   not registered  -> ask: register or keep local
 build-storybook --> static site --> any host the user picks
```

## Capabilities

### New Capabilities

None. The component page belongs to `design-system`.

### Modified Capabilities

- `design-system`: the component page (Storybook set up on a yes, stories per entry, descriptions from DESIGN.md, second run, sample data, phone, accessibility as warnings), and the `stories` check.
- `build-readiness`: reuse first also names the new reusable components a UI change will add, and the answers are recorded.
- `quality-gates`: the design check at verify lists every added or changed component and asks to register or keep local, reports story gaps, and runs the story tests as advisory.
- `skill-routing`: the routing block registers confirmed components while building.

## Impact

- `plugins/kit/skills/design-system/SKILL.md`, `plugins/kit/scripts/design-system.mjs` (`stories`, `registered`), new templates in `plugins/kit/templates/storybook/` (the DESIGN.md helper, its type declaration, the font check story).
- `plugins/kit/skills/ready/SKILL.md` (reuse first) and `plugins/kit/skills/verify/SKILL.md` (design check).
- Tests in `tests/kit/design-system.test.mjs`, evals in `evals/design-system/cases.yaml`.
- `toolkit.yaml`: Storybook stays on trial until the built skill passes its own trial on a fresh Acme copy.
- Projects: Storybook's packages, `.storybook/`, stories, and its edits to `vitest.config.mts`, `AGENTS.md` and `.gitignore`, only on the user's yes.
