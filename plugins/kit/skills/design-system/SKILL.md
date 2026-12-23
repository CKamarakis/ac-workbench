---
name: design-system
description: First run of a web app's design system - write DESIGN.md with Impeccable or merge into the one there, list the reusable components with their files, find near-copies (the same thing built twice) and let the user sort them in one batch, tidy the file, put the planned merges in loose ends, and offer the component page (a Storybook site with one docs page per DESIGN.md component, its description read from DESIGN.md). Never changes app code. Use when the user asks to set up or clean up a design system, find duplicate or repeated components, make the UI consistent, or fix DESIGN.md, want a page that shows their components, or when /kit:ready offers it because DESIGN.md names no component files.
---

# Kit design system

One run per project gives the agent a list of what already exists, so new screens reuse it. **It never changes app code.** Merges are later changes, one each, from the loose ends (spec: design-system).

```
status --> DESIGN.md: /impeccable document (none) or merge (exists)
       --> component list: one entry per reusable component, `@path` file reference, at most 5 lines
       --> shortlist (script) --> you judge it --> at most 10 groups in one message --> the user answers in one reply
              same thing / variant --> loose ends (one per group)
              different            --> "Kept apart on purpose" in DESIGN.md
       --> tidy (asking before each move) --> words before and after
       --> component page: offer (no page) or add missing stories (page there)
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/design-system.mjs" <status|components|shortlist|check|lookup|stories|page-files|storybook-install|story-report> --dir . [--files a,b] [--term <t>] [--font <family>] [--json]
```

## Steps

1. **Status:** `design-system.mjs status --dir .`.
   - **Not web-ui:** say the skill is for web apps (web-ui projects), and stop. Change nothing.
   - **Impeccable not installed:** offer its project-scope install, the line `status` prints, on a yes. On a no, stop and say the first run needs Impeccable to write and look up DESIGN.md.
   - **`DESIGN.md compacted`** or **`DESIGN.md is Impeccable's map, but ... is missing`**: see "DESIGN.md and Impeccable's files" below before writing anything.
2. **DESIGN.md.** Note `check`'s word count first, if the file exists.
   - **None:** run `/impeccable document`, then go on.
   - **Exists:** run `/impeccable document`. When Impeccable asks refresh, overwrite or merge, recommend **merge**: it keeps the sections the kit adds. A refresh can drop the file lines (step 3 puts them back).
3. **Component list.** Run `components`. Pick the **reusable** ones: used in more than one place, or a building block a new screen would reach for. Leave out one-off screens and pages.
   - Each gets an entry in DESIGN.md's `## Components` section, at most 5 lines:
     - line 1: a one-line summary, what it's for and when to use it
     - its file as a code span reference, `` `@src/components/ui/button.tsx` `` (relative to DESIGN.md's folder)
     - its variants, and how it looks if Impeccable didn't say.
   - An existing entry keeps its words, and gets the file line. `check` lists entries with no file (also after a refresh): name them and offer to put the lines back, on a yes.
4. **Near-copies.** Run `shortlist`. It groups components that share props or have their own arrow-key code, strongest first, and leaves out kept-apart pairs. **Judge every group** before the user sees it: read the components. Drop groups that only share a data shape a parent passes down, or follow a framework rule. Keep the ones that do the same job.
   - **None left:** say no near-copies were found, and ask nothing.
   - **More than 10:** show the 10 biggest, and name how many are left for the next run.
5. **Ask in one message** (spec: "The user sorts near-copies in one batch"). Per group: a short table (component, what it does, where it's used, its file) and your recommendation with its reason (which one to keep or build on, and why: used more, follows the tokens, handles the keyboard). End with: "Answer each group: same thing, variant, or different. 'Go with your recommendations' is fine." Never decide a group yourself.
6. **Write the answers:**
   - **Same thing or variant:** one loose end per group.
     ```bash
     node "${CLAUDE_PLUGIN_ROOT}/scripts/loose-ends.mjs" add --dir . --kind cleanup --origin review --tags design-system --text "Merge <A, B, C> (<files>) into <the one to keep>: <same thing|variant>, from the design system run <date>"
     ```
   - **Different:** one line under `## Kept apart on purpose`, the last section of DESIGN.md (add the heading if it's missing): `- **<what>** (`<file>`, `<file>`): <the user's reason> (user, <date>).` Name every file in code spans: the shortlist reads them to never group these again.
7. **Tidy, asking before each move** (spec: "Tidy step asks before each move"). Show each proposed move with its text, and change nothing without a yes.
   - **Behaviour** (timers, stages, wording, what happens when): find the spec that holds it (`openspec/specs/`). Only when one does, offer to replace the text with a pointer to that spec. Otherwise it stays.
   - **Values the prose names that aren't tokens:** offer each as a frontmatter token with its value from the stylesheet. A family of many shades (more than about 8) gets a pointer to its source file instead.
   - **History** (who changed what when): offer to keep only the decision.
8. **Check and report:** run `check`. Show: entries written, entries still without a file, entries over 5 lines, stale references, groups sorted (and where each answer went), and the word count before and after. Say the merges are in loose ends (`/kit:loose-ends`), each to be built as its own change. Then the companion refresh offer, as "DESIGN.md and Impeccable's files" below says.

9. **Component page** (spec: design-system "Component page offered and set up on a yes"). Only when DESIGN.md names component files. Run `stories`.
   - **Page there** (`component page: present`): run `page-files` (step 3 below) first. It adds what's missing, replaces the helpers kit 2.6.0 copied when they're unedited (they can't read a compacted DESIGN.md), and removes 2.6.0's `raw.d.ts`, which the page no longer needs. Say what it updated or removed. For each `edited, can't read a compacted DESIGN.md` line, ask: replace it with the kit's current file (recommended, after showing what's in theirs), or keep it. Then write stories only for the entries under `no story`, with the rules below. Never rewrite an existing story. Before writing one, look for a story file next to the entry's first file: one there without `designSection` was written by hand, so don't write another. Offer to add the entry's `designSection` description to it, on a yes. For each story under `no DESIGN.md entry (removed or renamed)`, ask: delete it, point it at another entry, or keep it. Change nothing without an answer.
   - **No page, not Next.js** (`next` isn't in `package.json`): say the component page supports Next.js apps only for now, and stop.
   - **No page:** offer it once with **AskUserQuestion**: a site that shows each DESIGN.md component live, with its variants and its DESIGN.md description, for checking what exists while building. Say that it adds Storybook's packages and its 6 AI skills to the project, and that the setup costs tokens. Install nothing without a yes. On a no, go on to the report.
   - **On a yes:**
     1. `git status --porcelain -uall`. Uncommitted changes: ask to commit them first, so the file list covers only the setup. On a no, keep that list: step 5 leaves its files out and says they were changed before the setup.
     2. Install: run the command `design-system.mjs storybook-install --dir .` prints. It installs the Storybook version the kit tested (its `reviewed_version`), never `@latest`, with the package manager from the project's lockfile. When it says the kit hasn't tested a version, pass that line on to the user.
     3. `design-system.mjs page-files --dir . --font "<family>" [--heading-font "<family>"]`, with the app's interface font: the first family of the `font-family` its global stylesheet gives `html` or `body`. Give `--heading-font` when the stylesheet gives `h1` to `h6` another font (follow a variable such as `--font-sans` to its value). A `next/font` family in the root layout (`app/layout.tsx` or `src/app/layout.tsx`) counts only when the stylesheet uses its variable first: it can be just a fallback. When you can't tell, ask the user. It copies the DESIGN.md helper, the font check and the server action stubs into `.storybook/` every time, and keeps any file already there. When it says the font isn't filled in (none given, or characters other than letters, digits, spaces, `.`, `_`, `-`), tell the user to put the name in `APP_FONTS` in `.storybook/font-check.stories.tsx`: until then the font check fails. In `.storybook/main.ts`, add `"./font-check.stories.tsx"` to the `stories` list (the installer's list covers only the app's folders), and add the stubs: `import { serverActionStubs } from './server-action-stubs.ts'` (with the extension: Storybook warns on every command without it) and `viteFinal: (config) => ({ ...config, plugins: [serverActionStubs(), ...(config.plugins ?? [])] })`. They stand in for `"use server"` files, which would otherwise pull the app's database code into the page. When the app's font changes later, the font check's `APP_FONT` line in `.storybook/font-check.stories.tsx` is the one to edit.
     4. Run `npx storybook skills setup` and hand its plan to one agent, with the kit's rules:
        - the kit's rules win where Storybook's plan differs (titles, how many stories). Keep the plan's other parts, such as its CSS check story and tags.
        - stories only for DESIGN.md entries that name a file, one file per entry, next to the first file the entry names, with every variant the entry names, plus disabled and loading where the component has them. The entry's other files get stories in the same file.
        - each story file's meta: `title: 'Design system/<entry name>'` (a `/` in the entry name becomes ` - ` in the title only, since Storybook reads `/` as a folder) and `parameters: { docs: { description: { component: designSection('<entry name>') } } }`, imported from `.storybook/design-md`. Never copy DESIGN.md's words into a story or a comment.
        - made-up sample data for a component that needs app data or sign-in. Sample data and providers that several stories share go in `.storybook/sample-data.tsx`, never as a global decorator. One that still can't show on its own gets no story, and is listed with the reason.
        - `.storybook/preview.css` sets the font variables the root layout's `next/font` would set, and loads those fonts too (an `@import` of the same Google Fonts, or `@font-face` for local files), since naming a font doesn't load it. A font loaded with `preload: false` only needs loading when a component on the page shows it. `preview.tsx` imports it with the app's global CSS, which brings the app's own `@font-face` fonts.
        - light and dark through `@storybook/addon-themes` the way the app switches (`withThemeByClassName` for a `dark` class), and the phone sizes from `INITIAL_VIEWPORTS` (`import { INITIAL_VIEWPORTS } from 'storybook/viewport'`)
        - in `preview.tsx`: `tags: ['autodocs']`, so every entry gets its docs page with the DESIGN.md description. Without it there are no docs pages.
        - `parameters.nextjs.appDirectory = true` when the app uses the App Router (an `app/` or `src/app/` folder), so `next/navigation` works
        - `parameters.a11y.test = 'todo'` in `preview.tsx`: accessibility problems are warnings, never failures
        - Storybook's example stories removed, and the `../src/**/*.mdx` line in `main.ts` with them when no other `.mdx` file is left (it warns on every build). A wait before checking an animated popup.
        - a `test:stories` script in `package.json`: `vitest run --project storybook`. When the project's `test` script runs plain `vitest` (no `--project`), it now runs the story tests too, and a failing story would block the archive at verify. So add `--project` with the app's own projects to it, and say so in the file list: story tests run only through `test:stories`.
        - then run the story tests (`test:stories`) and fix the failures it can, and the static build (`npm run build-storybook`) once
     5. List every file the setup changed or added (`git status --porcelain -uall`, without the files listed in step 1), `package.json` and the test configuration included. A file in step 1's list that the setup changed again (often `package.json`) is listed too, marked "also changed before the setup". Then `stories` again: anything still under `no story` is named with its reason. Show the accessibility warnings, which the terminal never prints: `npm run test:stories -- --reporter=json --outputFile=.kit-tmp/stories.json` (create `.kit-tmp/` with a `.gitignore` of `*` first when it's missing, so it's never committed), then `design-system.mjs story-report --file .kit-tmp/stories.json`. It names each element and what's wrong.
   - **A step fails:** stop. Show the error and the files changed so far, and offer the undo: remove Storybook's packages and its scripts in `package.json` (`storybook`, `build-storybook`, `test:stories`), `.storybook/`, the stories, its 6 AI skills in `.claude/skills/` and `.agents/skills/` with `skills-lock.json`, and its lines in `vitest.config.*`, `AGENTS.md` and `.gitignore`. With the commit from step 1, `git status` shows them all. Undo nothing without a yes.
     - **Windows blocked a file** ("An Application Control policy has blocked this file"): say that Windows security (Smart App Control) refused a file it doesn't know yet, and name the file from the error. It's a Windows setting, so never suggest turning it off and never try another way around it. Offer the undo above, and offer to try the setup again later, since Windows may let the file through once it knows it better (unverified).
   - The page is a static site: `npm run build-storybook` writes `storybook-static/`. Where to host it is the user's choice. At phone width, use the page's viewport toolbar or the browser's developer tools.

## DESIGN.md and Impeccable's files

Spec: design-system "Compacted DESIGN.md read and written", "Companion file refresh offered after kit edits", "Large DESIGN.md note explained". This section applies to every kit step that edits DESIGN.md: this skill, `/kit:verify` and registration while building.
- **Where the full text is.** `design-system.mjs` reads it for you: DESIGN.md, or `.impeccable/design-full.md` after Impeccable compacted DESIGN.md into a short map (`status` and `check` print `DESIGN.md compacted: full text in .impeccable/design-full.md`).
  - When compacted, write entries, file lines and the kit's last sections into `.impeccable/design-full.md`, never into the map. After the first such edit in a step, say once: "Impeccable's short DESIGN.md won't list this component until it's compacted again. Its own lookup already finds it."
  - **Map without its full text** (`status` says the file is missing): say so, and write nothing to DESIGN.md until the user restores the file or rewrites DESIGN.md with `/impeccable document`.
- **Companion refresh.** When the step edited DESIGN.md's full text and `.impeccable/design.json` exists, offer once at the end of the step, with **AskUserQuestion**: refresh Impeccable's companion file with `/impeccable document`, companion only (it keeps DESIGN.md as it is). Say why: Impeccable's companion file holds a fingerprint of DESIGN.md, and its doctor reports it out of date after any edit. On a yes, run it and ask for a refresh of the companion file only. On a no, change nothing. Never run `impeccable design-sidecar stamp` yourself: Impeccable says it must follow a review of the companion file.
- **"DESIGN.md is large" (`design-md-sprawl`)**. When Impeccable's doctor or its weekly note names it, say once in the step: the kit's component list makes DESIGN.md long on purpose, Impeccable already hands agents a short map of it, and compacting is optional. The kit works either way. Never compact DESIGN.md yourself, and never set `"stalenessCheck": false`: it also hides Impeccable's useful notes.

## Rules

- Never edit app code, and never merge components here. The component page adds Storybook's files and stories next to the components, and never changes a component.
- Never decide a near-copy group, and never write an answer the user didn't give. "Go with your recommendations" counts as an answer for every group.
- DESIGN.md keeps Impeccable's format. The kit adds only the file lines and the last sections, `## Kept apart on purpose` and `## Local on purpose`, in the full text wherever it is.
- In a big app, the user can scope the run to one folder: `shortlist --files src/components/plans`.
