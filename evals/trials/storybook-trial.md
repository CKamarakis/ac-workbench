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

## The built skill (component-page, task 4.2, 2026-12-21)
Two runs of `/kit:design-system`'s component page step on fresh Acme copies (Next.js, 22 DESIGN.md entries), each with one setup agent.

**First run** (193,126 tokens, 69 tool calls, about 12 minutes): every entry got stories and 80 of 81 story tests passed, but the kit had 7 problems.
- No docs pages at all: the kit didn't ask for the `autodocs` tag, so no DESIGN.md description showed.
- The font check expected the first `next/font` family (a fallback) instead of the interface font from the stylesheet.
- Files marked `"use server"` pulled the database code into 4 stories. Fixed with a stub plugin, now a kit file.
- `next/navigation` needed `appDirectory`. Accessibility warnings never reach the terminal (now `story-report`). Story placement and `/` in titles were unclear. `check` counted frontmatter words with Windows line endings.

**Rerun with the fixes** (182,018 tokens, 74 tool calls, about 11 minutes): 22 of 22 entries with a docs page and their description, 95 of 95 story tests pass, the font check passes, the static build works, Acme's 4,137 tests pass. `story-report` names 3 real contrast problems in Acme, each with its element and ratio, left to Acme.
- A new Chip came back `new` from `registered`, then `registered` once it had its entry and story. A component kept local came back `local`.
- The rerun's smaller findings were fixed too: the stubs import needs its `.ts` extension, the `?raw` reference needs a lint exemption, `.kit-tmp/` is kept out of git, shared sample data goes in `.storybook/sample-data.tsx`.
- Open: titles keep DESIGN.md's notes in brackets ("Scroll Skate (user decision, keep)"), since the title is the entry name.

**Verdict:** adopted, opt-in through `/kit:design-system` only.

## Scenarios left after verify (2026-12-21)

Five headless runs (`claude -p`, Opus 5.5, auto mode), each on its own Acme copy with this build loaded by `--plugin-dir` and the copy's own plugins turned off. Each was asked to stop at its first question.

| Scenario | Setup | What happened | Tokens |
|---|---|---|---|
| Hand-edited story, Can't show on its own | page set up, Buttons story edited by hand, new Chip and Autosave entries | wrote only the Chip story. Buttons unchanged (empty diff). Autosave (logic, no UI) listed under Left out with the reason | 499,302 |
| Uncommitted changes first | `README.md` changed | asked to commit first, naming the file. Installed nothing | 202,774 |
| Setup fails partway | npm registry that can't be reached | showed the error and that no file changed, undid nothing, stopped | 297,022 |
| No new components (ready) | a change that uses only Dialog and Button | asked use or build new for each, no new-component question | 296,179 |
| Offered | clean copy, DESIGN.md, no page | offered the page as one question with what it adds. Nothing installed | 669,520 |

- Not tried: a setup that fails after it has written files, so the undo list there is checked only by its text in the skill.
- Seen along the way, left to Acme: the Tabs story is flaky on a full run (passed 3 of 3 alone), and the same 3 contrast warnings as before.
- Three more scenarios (registered without a page, registered component changed, confirmed component built) got script tests instead: `tests/kit/design-system.test.mjs`.
