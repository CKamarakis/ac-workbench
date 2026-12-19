---
name: design-system
description: First run of a web app's design system - write DESIGN.md with Impeccable or merge into the one there, list the reusable components with their files, find near-copies (the same thing built twice) and let the user sort them in one batch, tidy the file, and put the planned merges in loose ends. Never changes app code. Use when the user asks to set up or clean up a design system, find duplicate or repeated components, make the UI consistent, or fix DESIGN.md, or when /kit:ready offers it because DESIGN.md names no component files.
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
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/design-system.mjs" <status|components|shortlist|check|lookup> --dir . [--files a,b] [--term <t>] [--json]
```

## Steps

1. **Status:** `design-system.mjs status --dir .`.
   - **Not web-ui:** say the skill is for web apps (web-ui projects), and stop. Change nothing.
   - **Impeccable not installed:** offer its project-scope install, the line `status` prints, on a yes. On a no, stop and say the first run needs Impeccable to write and look up DESIGN.md.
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
8. **Check and report:** run `check`. Show: entries written, entries still without a file, entries over 5 lines, stale references, groups sorted (and where each answer went), and the word count before and after. Say the merges are in loose ends (`/kit:loose-ends`), each to be built as its own change.

## Rules

- Never edit app code, and never merge components here.
- Never decide a near-copy group, and never write an answer the user didn't give. "Go with your recommendations" counts as an answer for every group.
- DESIGN.md keeps Impeccable's format. The kit adds only the file lines and the last section, `## Kept apart on purpose`.
- In a big app, the user can scope the run to one folder: `shortlist --files src/components/plans`.
