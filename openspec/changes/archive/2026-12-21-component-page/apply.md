# Apply Receipt

**Change**: `component-page`
**Applied at**: `2026-12-21`
**Workspace**: worktree `.claude/worktrees/component-page` on branch `wt/component-page`, from `design-system-storybook`

## Tasks

- All 10 tasks done. Task 4.2 ran twice on fresh Acme copies (see Trial).

## Group reviews

- Group 1 (scripts): 3 findings, 5 probes. Fixed: story files in `.ts`, `.js` and `.mdx` are read, names with quotes match, removed or renamed entries are worded as such, route files (`page.tsx`, `layout.tsx`) are left out of `registered`, ready's local answers are listed to record in DESIGN.md (`toRecord`), Reuse lines with no name or a backslash path count. Kept: a bare file name (`button.tsx`) matches any file of that name, the rule every existing check uses.
- Group 2 (templates): 3 findings, 5 probes. Fixed: the font check is added to Storybook's stories list (the installer's list covers only the app's folders), an empty DESIGN.md section gets its own note, the font name is trimmed, the skill says which file to edit when the app's font changes. Kept: the font check compares the declared font (D4). A fenced code block with a heading line inside an entry cuts the section, as every existing check does.
- Group 3 (skills): 5 findings, 5 probes. Fixed: story tests get their own `test:stories` script, and the setup offers to keep them out of a plain `vitest` test script so a failing story can't block verify unnoticed. Registration and the component page checks run at verify when DESIGN.md exists and the change touched UI files, even without the UI review, so ready's local answers always reach DESIGN.md. The undo names the AI skills, `skills-lock.json` and the scripts. The file list uses `git status --porcelain -uall` and leaves out files changed before the setup. The package manager comes from the project's lockfile. The layout can be in `src/app`, with `next/font/local` too. A page set up without the helper gets it from `page-files`. One eval asked for more than the skill does, and was corrected.

## Trial (task 4.2)

- First run: 7 kit problems, all fixed. The biggest: no docs pages without the `autodocs` tag, the font check expecting a fallback font, and `"use server"` files breaking 4 stories (now a shipped stub plugin).
- Rerun on a fresh copy: 22 of 22 docs pages with their DESIGN.md description, 95 of 95 story tests, static build, Acme's 4,137 tests and lint pass. Its smaller findings were fixed too.
- Visual check (asked for at the start): the built page at desktop, dark mode and 390 px, and an example at iPhone width from the toolbar. No layout problems.
- Registration: a new component came back `new`, then `registered` with its entry and story. A local one came back `local`.
- Storybook's verdict in `toolkit.yaml`: adopted, opt-in through `/kit:design-system`.

## Visible changes

- `/kit:design-system` offers the component page in Next.js apps, sets it up on a yes, and on a second run adds stories only for entries that have none.
- `/kit:ready` names new reusable components and asks register or local.
- `/kit:verify` asks register or local for every new component, records local ones in DESIGN.md's `## Local on purpose`, lists story gaps, and runs the story tests, all advisory.
- A routing line: a component marked register gets its DESIGN.md entry and story while building.
- `design-system.mjs story-report` lists failing stories and accessibility warnings with their element and detail.

## Decisions

- The server action stub plugin ships as a kit file (`server-action-stubs.ts`), copied by `page-files`: without it, any story that reaches a `"use server"` file fails to load.
- Titles keep the DESIGN.md entry name in full, notes in brackets included. Only a `/` is replaced, since Storybook reads it as a folder.
- `design-md-section.ts` holds the pure section reader, so it's tested without Storybook. `design-md.ts` (D2) imports it. Both are copied to `.storybook/`.
- `page-files` copies the template files and never overwrites one that's there.
- The ready and verify evals for this change went into `evals/design-system/cases.yaml`, next to the existing reuse-first and design check evals, not `evals/ready` and `evals/verify` as tasks 3.2 and 3.3 say.
