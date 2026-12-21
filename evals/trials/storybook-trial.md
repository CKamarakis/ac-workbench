# Storybook trial: a component page for the design system (2026-12-21)

On a copy of Acme in `../temp` (Next.js 16, React 19, Tailwind, shadcn), for M30's component page part (`knowledge/prds/design-system-for-consistent-ui/component-page.md`).

## What was tried

- `npm create storybook@latest --yes --type nextjs --features docs test a11y ai`: Storybook 11.0.7 with `@storybook/nextjs-vite`, autodocs, the accessibility addon, the Vitest addon and Storybook's 6 AI skills.
- `npx storybook skills setup`, handed to one agent: its fixed plan (about 12 files read, up to 10 stories, one test run), plus the kit's rules below.

## Results

- **10 components, 29 stories, all story tests pass.** Static build (`build-storybook`) works. Acme's existing tests still pass (4,137) and the type check is clean.
- **Nothing written twice works.** A 15-line helper imports DESIGN.md with Vite's `?raw` and returns one `### <Name>` section, which each story sets as its docs description. It throws when a heading is missing. Needs one type declaration for `?raw`.
- **Dark mode:** `@storybook/addon-themes` with the class strategy, matching the app's `dark` class.
- **Phone:** Storybook's own phone layout works on the built site at 390 px (checked), and each story can be shown at iPhone widths.
- **Cost:** 114,168 tokens, 37 tool calls, about 8 minutes, for setup plus 10 components.
- **The accessibility check found a real problem:** a button's text contrast at about 4.0:1, below 4.5:1. Left to the project.

## What a kit skill must handle

- Fonts set by `next/font` in the root layout don't reach Storybook. The stories passed while showing the wrong font, so a font check is needed.
- Animated popups need a wait before a visibility check.
- Titles come from file names in lowercase. Take them from DESIGN.md instead.
- The install edits `package.json`, `vitest.config.mts`, `AGENTS.md` and `.gitignore`, and adds 6 skills in `.claude/skills/` and `.agents/skills/`.

## Also checked

- **Ladle:** rejected from its own docs and repo. No autodocs page, no CSF 3, an open Tailwind 4 bug, last release Nov 2025 (year inferred).
- **Impeccable's Design System Panel:** shows hand-written HTML copies from `.impeccable/design.json`, not the real components, so it can drift.
