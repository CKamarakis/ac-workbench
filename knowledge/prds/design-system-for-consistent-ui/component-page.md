---
title: Component page
status: Building
part-of: design-system-for-consistent-ui
sources:
  - notes/2026-12-18-design-system-for-consistent-ui-across-projects.md
change: component-page
---

<!-- One part of a bigger PRD. The parent holds Problem, Users, Goals and Out of scope; this part holds only what one change builds. Keep it short. -->

## Scope

A page of the app's design-system components, built with Storybook: one docs page per DESIGN.md component, with live examples, a props table, light and dark, and phone widths. You use it while building, to see which components already exist (`explore/design-system-page.md`).

**In:**
- `/kit:design-system` sets Storybook up and writes the stories, with Storybook's own AI skills.
- Descriptions read from DESIGN.md, never copied.
- A component that's new or changed in a change is registered in the library in that same change: its DESIGN.md entry and its story. `/kit:verify` flags one that wasn't.
- Storybook's entry in `toolkit.yaml` after the trial.

**Left out:**
- Hosting. The kit builds the static site (`storybook-static`, plain HTML and JavaScript), and where to host it is the user's choice. Chromatic, Storybook's hosting service, isn't used.

Assumption: web apps on Next.js and React (Storybook's `nextjs-vite`). Other frameworks aren't tried.

## Requirements

**Setup**
- Given a web-ui project with DESIGN.md and no Storybook, when I run `/kit:design-system`, then it offers the component page. On a yes it installs Storybook (docs, accessibility, tests, themes) and shows every file it changed.
- Given Storybook and stories already exist, when I run `/kit:design-system` again, then it writes stories only for components that have none, never overwrites a story, and lists stories whose component has left DESIGN.md so I decide (user, 2026-12-21).
- Given the app sets its fonts in its root layout, when Storybook is set up, then the stories show the app's fonts, and a check fails if they don't.
- Given the app switches dark mode with a class or attribute, then Storybook's toolbar switches light and dark the same way.

**Stories**
- Given a DESIGN.md component, when its stories are written, then its docs page shows that component's DESIGN.md section as its description, read when the page builds, never copied.
- Given a component, then its page shows each variant DESIGN.md names, plus disabled and loading where the component has them, each as a live example.
- Given a component needs app data, sign-in or other app state, then its story uses made-up sample data. If it still can't show on its own, it's left out and listed with the reason (user, 2026-12-21).
- Given a DESIGN.md heading is renamed, when Storybook builds, then the page still builds, its docs page says no DESIGN.md section has that name, and `/kit:verify` warns (user, 2026-12-21).
- Page titles come from the DESIGN.md names, not the file names.
- The accessibility check runs on every story and reports problems as warnings. It doesn't block.

**Phone**
- Given I open the page on a phone, then it uses Storybook's phone layout, and any example can be shown at phone width.
- Any example can be shown at phone width from the desktop page, with Storybook's toolbar or the browser's developer tools. No server is added (user, 2026-12-21).

**Registered as you build**
- Given a UI change, when `/kit:ready` runs, then its reuse-first step names the new components it expects to be reusable, I confirm, and the answer goes into design.md (user, 2026-12-21).
- Given a change makes a component confirmed at ready, or changes a registered one, when the build is done, then the same change adds or updates its DESIGN.md entry and its story.
- Given a change added or changed a component, when `/kit:verify` runs, then it lists every such component, including those `/kit:ready` did not foresee, because by verify the components are in their final form (user, 2026-12-21). For each new one not registered, it asks in one batch: register it (DESIGN.md entry and story, in this change) or keep it local. A registered component that changed gets its entry and story updated.
- A component kept local is a one-off for a single screen. It gets no entry and is not asked about again, like "Kept apart on purpose".

## Done when

- On a fresh copy of Acme, one `/kit:design-system` run gives a working Storybook with every DESIGN.md component that can show on its own: story tests pass, the static site builds, and the existing tests still pass.
- The built site opens at phone width (390 px) in an automatic check, using Storybook's phone layout.
- A change that adds a component on that copy registers it, and verify flags one left out on purpose.
- The trial records the tokens for the first run and for one registered component. There's no limit (user, 2026-12-21).
- `toolkit.yaml` has Storybook's verdict and its evidence.

## Open questions

- None. The five questions from the fresh review were answered by the user on 2026-12-21.
