# Design

## Context

- See proposal.md for why. Evidence: `evals/trials/storybook-trial.md`, `knowledge/explore/design-system-page.md`.
- `/kit:design-system` (skill) judges and asks. `design-system.mjs` (zero-dependency script) gives the facts: `components`, `shortlist`, `check`, `reuse`, `lookup`, `merges`. Components entries name files as `` `@<path>` ``.
- `/kit:ready` reuse first writes the change's Reuse section with `design-system.mjs reuse`, one line per component: `` - <name> `@<file>`: use|extend ``.
- `/kit:verify`'s design check runs with the UI review: `shortlist --files <UI files the change added or changed>` and `check`.
- Storybook 11 facts from its docs and the trial:
  - `npm create storybook@latest --yes --type nextjs --features docs test a11y ai` installs `@storybook/nextjs-vite`, the docs, accessibility and Vitest addons, and Storybook's AI skills. It edits `package.json`, `vitest.config.mts`, `AGENTS.md`, `.gitignore`, and writes `.storybook/` and example stories.
  - `npx storybook skills setup` prints a fixed plan for an agent (about 12 files read, up to 10 stories, one batched test run, example stories removed).
  - A docs description comes from `parameters.docs.description.component` and renders as Markdown. Vite's `?raw` import of DESIGN.md worked in the trial. It needs a `declare module '*?raw'` file.
  - `@storybook/addon-themes` `withThemeByClassName` switches the app's `dark` class. The viewport toolbar takes `INITIAL_VIEWPORTS`.
  - The accessibility addon's `parameters.a11y.test`: `'todo'` reports without failing, `'error'` fails.

## Goals / Non-Goals

**Goals:**
- Facts in the script with tests: which entries have stories, which components a change added or changed, and whether each is registered or local.
- Storybook's own installer and AI skills do the Storybook work. The kit adds only its rules and five small files (the DESIGN.md helper and its reader, the `?raw` type, the font check and the server action stubs).

**Non-Goals:**
- Hosting, visual comparison over time (Chromatic), and Storybook's MCP server.
- Frameworks other than Next.js with React. The setup refuses others for now and says so.
- Merging components (loose ends, as before).

## Decisions

- **D1 Storybook's installer, then its setup plan with the kit's rules.** On the user's yes, the skill runs the create command above, then hands `npx storybook skills setup`'s plan to one agent, adding the kit's rules: stories only for DESIGN.md entries, descriptions through the helper (D2), the font check (D4), themes and viewports, the accessibility setting (D5), example stories removed. Then it lists the changed files (`git status --short` before and after).
  - Alternative: the kit writes Storybook's config itself. Rejected: Storybook's own setup knows its versions, and is kept current by Storybook.
  - Only when the project uses Next.js (`next` in `package.json`). Other web apps get "not supported yet".
  - Storybook's 6 AI skills stay in the project (user, 2026-12-21): setup and registration use `write-stories`, and Storybook keeps them current.
  - Uncommitted changes: ask to commit first, so the changed-files list and any undo cover only the setup (user, 2026-12-21).
  - A failed install or story writing stops the run, shows the error and the files changed so far, and offers the undo steps from the Migration Plan. Nothing is undone without a yes (user, 2026-12-21).
- **D2 A shipped helper for descriptions.** `plugins/kit/templates/storybook/design-md.ts` (copied to `.storybook/design-md.ts`) imports DESIGN.md with `?raw`, and `designSection(name)` returns the text of one `### <name>` section. A missing section returns the note "No DESIGN.md section named <name>." instead of throwing, so the build goes on (spec: "Heading renamed"). `raw.d.ts` comes with it.
  - Each story file's meta: `title: 'Design system/<entry name>'` and `parameters.docs.description.component: designSection('<entry name>')`.
  - Alternative: JSDoc on the components. Rejected: it copies DESIGN.md's words into the code.
  - Titles keep the DESIGN.md entry name in full, notes in brackets included (user, 2026-12-21). Only a `/` becomes ` - `, since Storybook reads it as a folder. `preview.tsx` sets `tags: ['autodocs']`: without it no docs page is built, so no description shows (Acme trial).
- **D3 `design-system.mjs stories`.** Reads DESIGN.md's Components entries and every `*.stories.tsx` (not `node_modules`, not `.storybook`). A story file belongs to the entry it passes to `designSection('<name>')`. It reports:
  - `missing`: entries naming a file with no story
  - `unknown`: stories asking for a section DESIGN.md doesn't have
  - `gone`: stories whose entry left DESIGN.md (same as `unknown`, reported once, listed for the user)
  - `present`: whether the project has the component page (`.storybook/main.*`).
  The second run (spec: "Second run adds only missing stories") writes stories only for `missing`.
- **D4 Font check story.** The setup copies `plugins/kit/templates/storybook/font-check.stories.tsx`: a play test that reads the computed `font-family` of a sample text and a heading, and fails when either first family isn't the app's. `page-files --font` (and `--heading-font` when headings differ) fills them in from the app's stylesheet (`html`/`body` and `h1`-`h6`): a `next/font` family in the layout can be only a fallback (Acme trial). A name it refuses leaves `__APP_FONT__`, so the check fails until the user fills it in, and every other file is still copied. `.storybook/preview.css` sets and loads the fonts Storybook doesn't get from the layout (trial finding).
- **D5 Accessibility as warnings.** `parameters.a11y.test = 'todo'` in `preview.tsx`. Results show in the story panel and the test output, never as failures (spec: "Accessibility checks warn").
- **D6 Registered or local, from DESIGN.md and the Reuse section.**
  - Ready (spec: build-readiness "New components named at ready"): the skill names planned new component files that look reusable. The Reuse section gets new answer words: `` - <name> `@<file>`: register `` or `` : local ``. `design-system.mjs reuse` accepts them.
  - `design-system.mjs registered --dir . --files <UI files the change added or changed>` returns, per exported component in those files: `registered` (a DESIGN.md entry names the file), `local` (a `## Local on purpose` line in DESIGN.md names it), or `new`. It also returns `register` answers from the change's Reuse section that still have no entry.
  - Verify asks about each `new` in one batch. Register: the skill writes the DESIGN.md entry (and the story when `stories` says the page is present). Local: one line under `## Local on purpose`, a new last section next to "Kept apart on purpose", so later runs skip it. Google's DESIGN.md format keeps unknown sections (as for "Kept apart on purpose").
  - Alternative: keep local answers in a kit file. Rejected: DESIGN.md is already where the design answers live, and the agent reads it.
- **D7 Phone, no server.** The phone view is Storybook's viewport toolbar on the desktop page, and the browser's own developer tools. The kit adds no server to reach the page from a phone (user, 2026-12-21: "do not over engineer this"). Storybook's own layout already works at phone size (checked at 390 px in the trial).
- **D9 Verify uses the stories check and the story tests.** When `stories` says the page is present, the design check reports `missing` and `unknown` as advisory, and, when the change touched UI files, runs the story tests (`npx vitest --project storybook --run`, or the project's own script for them) and records failures and accessibility warnings as advisory (user, 2026-12-21).
- **D10 Registration while building.** One routing line: during apply, a component the Reuse section marks `register` gets its DESIGN.md entry, and its story when the page exists, in the same change. Verify (D6) catches what slips through (user, 2026-12-21).
- **D11 Server action stubs ship with the kit.** `page-files` copies `server-action-stubs.ts`, a Vite plugin added to `main.ts`, which turns each `"use server"` file into stubs that fail when a story calls them. Without it, any story whose component reaches a server action pulls the app's database code into the browser and fails to load (4 of 22 stories in the Acme trial).
  - Alternative: mock each module per project. Rejected: in the trial, mocking one module only moved the error to the next.
- **D8 Kit 2.6.0.** A new feature in a skill. `toolkit.yaml` keeps Storybook on trial until the built skill passes its trial on a fresh Acme copy (M30 T8).

## Risks / Trade-offs

- [Storybook's installer or setup plan changes between versions] → `reviewed_version` in `toolkit.yaml`, the monthly tool review, and the trial on Acme before it becomes a default.
- [The setup agent costs tokens] → recorded in the trial, no limit (user, 2026-12-21). The second run writes only missing stories.
- [`?raw` stops working with a future Vite] → the helper is one file, and `stories` still reports gaps without building.
- [DESIGN.md grows a "Local on purpose" section] → one line each, like "Kept apart on purpose".
- [Story tests are slow] → verify runs only the project's test scripts by its policy. Story tests run when the project's scripts include them.

## Migration Plan

- Nothing changes in a project until the user says yes to the component page. Projects without DESIGN.md or not on Next.js see no offer.
- Rollback: revert the kit commits. In a project, remove Storybook's packages, `.storybook/`, the stories and its lines in `vitest.config.mts`, `AGENTS.md` and `.gitignore`.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-21. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | Changes a routing block line every project gets, and extends the Reuse section format ready writes and verify reads; three skills and two script commands |
| Undo | medium | Reverting the kit commits undoes the kit; a project that said yes keeps Storybook until removed with the undo steps |
| Safety | low | No secrets, permissions, blocking hooks or user data; installs packages and Storybook's skills only on the user's yes |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Group review because:** reach rated high

<!-- kit-safeguards-data {"date":"2026-12-21","ratings":{"reach":{"level":"high","why":"Changes a routing block line every project gets, and extends the Reuse section format ready writes and verify reads; three skills and two script commands"},"undo":{"level":"medium","why":"Reverting the kit commits undoes the kit; a project that said yes keeps Storybook until removed with the undo steps"},"safety":{"level":"low","why":"No secrets, permissions, blocking hooks or user data; installs packages and Storybook's skills only on the user's yes"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"groupWhy":"reach rated high"} -->
