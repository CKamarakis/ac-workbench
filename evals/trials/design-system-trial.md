# Design system trial (M30 T1): a first run on Acme

Explore: `knowledge/explore/design-system.md`. Test bed: a copy of Acme in `Projects/temp` (a clone of its committed main, no remote, no `.env` files, packages installed). Run on 2026-12-18 and 2026-12-19, driven from an ac-workbench session with Impeccable's launcher pointed at the copy. Nothing ran in the real project.

## What ran

1. `impeccable context` in the copy: works from another session's folder (cwd set to the copy).
2. Component list: by hand, with code searches (file names, exported components, imports, comments). 132 component files, 222 exported components.
3. Near-copies: 5 groups found, sorted by the user in one batch.
4. DESIGN.md tidied by hand to the explore's structure rules, then read back through `impeccable design-lookup`.
5. Not run: `/impeccable extract` and any merge. By decision, merges are later changes, each with tests and a visual check.

## Findings for the kit

- **Impeccable can serve reuse-first.** Its `design-lookup <term>` searches DESIGN.md and returns each component's entry with its line number. Before the tidy-up, "picker" found nothing: its component list (the sidecar) holds preview snippets with no source file, and it was a month stale. After the tidy-up, "picker" returned the colour choice entry with its file and variants. So /kit:design-system only has to put a `File:` line and variants in each Components entry, and /kit:ready can call `design-lookup` for the reuse-first list. No lookup of our own is needed.
- **The component list is the kit's job.** Neither `document` nor the sidecar lists components with their files. Code searches found them in a few minutes, but names miss near-copies that are named differently. The first run needs a better signal than names: same props, same keyboard handling, same imports. This is not solved yet.
- **Near-copies came in 5 groups:** colour choice (4 components, the note's "3 pickers"), title editing (2 with the same rules), arrow-key movement (about 10 own copies next to one shared helper), message strips (8, kept apart), confirm dialogs (unverified). The user sorted all 5 in one answer, so one batch question works.
- **Sorting needs three answers plus a scope note.** "Variant" was the most common answer. "Different" often came with an exception ("keep it, but draw its swatches with the grid"), which the Kept apart line has to hold.
- **Behaviour could move out of DESIGN.md safely because the specs already held it.** The kit should check the spec before moving anything, and keep the text in DESIGN.md when no spec covers it.
- **Token drift was real:** 15 colours named in the prose were missing from the frontmatter (a pressed state, a notice, a set of user-pickable colours). A family of tinted shades (11 per theme) was left as a pointer to the CSS: listing every shade would make the file the pile the user worried about. Rule to refine: a value the prose names is a token, and a family of shades can point to its source.
- **The size warning measured the wrong thing.** The tidied file grew from 277 to 309 lines (15 tokens and the component lines) while its words went down (2,694 to 2,637). Lines aren't a good signal. Better candidates: words in the prose, or the length of one Components entry.
- **Impeccable keeps the extra section.** `design-lookup` read "Kept apart on purpose" normally. Whether Google's DESIGN.md linter accepts it is still unverified (no linter run).
- **Context loading reports setup issues** (a stale sidecar, no detector hook) and asks for a set closing line. The kit should pass that line on, not act on it.
- **Cost:** not measured. The session mixed the explore and the trial, so tokens can't be split out. Measure it on the next run.

## Linter trials (2026-12-19)

Both run on the same copy, on the tidied DESIGN.md and the app's source.

**Google's DESIGN.md linter** (`@google/design.md` 0.5.0, alpha, Apache 2.0). Run: `npx -p @google/design.md designmd lint DESIGN.md` (the README's Windows form).
- No errors, exit 0. The extra "Kept apart on purpose" section raised nothing, and neither did section order.
- File references work: a component entry with `` `@src/components/ui/button.tsx` `` passed, and one pointing at a missing file gave `broken-ref: External reference ... does not exist` (a warning).
- Noise: 31 `orphaned-tokens` warnings. A token used only in the prose counts as unused, since the rule only looks at the frontmatter's components. And 1 `missing-primary`: Impeccable names colours by what they are (`highlighter-yellow`), while Google's linter wants a key called `primary`. The two tools disagree on this one.
- Verdict: worth using for `broken-ref` and errors only, ignoring `orphaned-tokens` and `missing-primary`. It's fast and needs no tokens. Not a default yet: record it in `toolkit.yaml` when the skill is built.

**`@shadcn/lint`** (0.2.5, MIT, needs Tailwind v4 and ESLint 9.30+). Run with all six rules as warnings, in a separate config so the app's own lint rules stayed out. 12 seconds for the whole app.
- 1,502 findings in 109 files. Most are noise for an app that isn't built strictly on shadcn's rules:
  - `no-restyle` 1,024: it flags any class on a shadcn component, and the app styles them everywhere on purpose.
  - `no-inline-styles` 211: mostly positions and sizes on a drawing board, which need inline values.
  - `no-arbitrary-values` 223: 212 sizes and widths (many are fine, such as viewport widths) and 11 hard-coded colours in 3 files, 21 of them with a nearest-token suggestion.
  - `no-unknown-classes` 4: custom classes declared in plain CSS. Likely false alarms.
  - `no-raw-colors` 0: the app already uses its theme colours.
- The useful part is the 11 hard-coded colours with "use this token instead". That's what verify needs, but the rule mixes colours with sizes, so the kit would have to filter its messages.
- Verdict: not a default. Too noisy as it comes. `/impeccable audit` covers hard-coded colours, and a filtered run could come back later if the audit misses them.

## Shortlist calibration (2026-12-19, task 3.1)

`design-system.mjs shortlist` on the Acme copy, 332 components in the UI folders.
- **First run:** 404 "components" and groups of 16 and 10. Constants in capitals counted as components, a parent passing its props to a child it renders looked like a copy, and one shared prop chained whole folders together.
- **Fixes:** a name needs a lowercase letter. A pair where one file imports the other never links. Framework route files (error and page files) never link. Every member of a group must link to every other member, so groups can't chain.
- **Now:** 14 candidate groups, sorted by how much of their props they share. Both known cases are in: the two title editors, and two of the colour choosers (the other two share no props, and the user had sorted one of them as different). The own-arrow-key group of 13 holds all four colour choosers.
- **Noise left:** about 4 of the 14 are board parts that take the same board state, not copies. The skill has the agent judge every group before the user sees one, so the user should get 10 or fewer. That's the pass mark, and it's met only with the agent's judgment, not by the script alone.
- **DESIGN.md check:** the trial's file lines were plain code spans, so the check counted all 11 entries as having no file. As `@` references, 10 of 11 name a file, none is stale, and `design-lookup picker` returns the colour choice entry with its file.

## jscpd trial (2026-12-19, task 3.3)

`npx jscpd@5.4.4 src/components --min-tokens 50` on the Acme copy: 5.5 seconds, 339 files.
- 504 clones, 141 inside one file and 363 between files, in 219 file pairs. Half of the between-file clones are 9 lines or fewer.
- The biggest pairs are board toolbars sharing pasted code (up to 127 lines) and pairs of tests.
- **None of the 4 known near-copy pairs** (the colour choosers, the title editors). They were rebuilt, not pasted, so a token match can't see them.
- Verdict: dropped (`toolkit.yaml`). Pasted code is worth a code review, but it isn't the design system's question.

## Token trial (2026-12-19, task 3.2)

Headless runs (`claude -p`, Opus 5.5, auto mode) on the Acme copy, with this build loaded by `--plugin-dir` and the copy's own plugins turned off. Answers were "merge", "go with your recommendations" and "all yes", as in the earlier trial. Numbers are for the whole session, answers included.

| Step | Turns | Time | New context | Read from cache | Written |
|---|---|---|---|---|---|
| First run (`/kit:design-system`, 4 parts) | 29 | 4 min | 98k | 2.29M | 20k |
| `/kit:ready` on a small UI change (2 parts) | 12 | 1.3 min | 52k | 642k | 7k |
| `/kit:verify` on it, up to its questions | 19 | 5.5 min | 238k | 2.76M | 27k |

Not counted: planning the change (80k, 1.17M, 11k) and the build (113k, 4.2M, 26k, 11 minutes).

**What the first run did**
- Merged into the existing DESIGN.md: 8 entries got file lines and 14 were added. All 22 name a file, none is over 5 lines, no stale reference. 2,430 words before and 2,868 after.
- The agent kept 3 of the script's 14 groups: the two title editors and two colour grids (both variant, as the user had sorted them), and the same arrow-key code written in three toolbars (same thing). That third one is new: neither the user nor the first trial had seen it.
- The three answers went to loose ends. It asked before each of 6 tidy moves (2 behaviour moves to existing specs, 3 tokens, 2 history trims).

**What ready and verify did**
- Ready's reuse first named the colour picker, the menu and popover, and the label bar, all with their files, and wrote them under Reuse.
- **Miss:** the colour picker it named is the one the first run had just queued to merge into the shared grid (a design-system loose end). Reuse first reads DESIGN.md and the shortlist, never the loose ends, so it didn't say so.
- Verify ran the design check inside the UI review: no stale references and no near-copies. Correct for this change.
- Verify also hit two older kit issues: the scenario check matched common words ("Keyboard") to unrelated test files, and `/security-review` sees only uncommitted changes, so the agent reviewed the committed diff itself.

## Open

- A better near-copy signal than names (above).
- Where the list of merges lives. Loose ends looks like the right home: each merge is "left behind, no owner yet".
- The size signal, now words instead of lines.
