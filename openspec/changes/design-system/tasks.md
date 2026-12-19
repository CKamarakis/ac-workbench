# Tasks

## 1. Script

- [x] 1.1 `design-system.mjs components`: exported PascalCase components in UI files (via `visual.mjs classify`, tests excluded) with file, prop names, imports, line count and own arrow-key handling, with tests on fixture files
- [x] 1.2 `design-system.mjs shortlist [--files]`: groups from shared props (3 or more, common props ignored) and own arrow-key handling, kept-apart pairs left out, imports alone never linking (D2, D3), with tests for "Shared props", "Name alone" and "Kept apart"
- [x] 1.3 `design-system.mjs check`: Components entries without an `@` reference or over 5 lines, stale references, kept-apart lines and the prose word count, plus the linter's `broken-ref` and errors when `node_modules/.bin/designmd` exists (D6), with tests for "Entry too long", "Entry without a file", "Deleted file" and "Linter noise ignored" (fake linter in a fixture)
- [x] 1.4 `design-system.mjs reuse` writes or replaces the `## Reuse` section of a change's `design.md`, including the declined line (D7), with tests
- [x] 1.5 `design-system.mjs lookup --term`: runs the project's Impeccable launcher (`impeccable.cmd` on Windows) with `design-lookup`, an error with the install line when it's missing, with a test for the missing case

## 2. Skills

- [x] 2.1 New skill `/kit:design-system`: web-ui check, document or merge (merge recommended), component list with `@` references and one-line summaries, shortlist judged by the agent, one batch of sort questions, answers to loose ends (D4) and "Kept apart on purpose", tidy step asking before each move, word count before and after, and no app code changed
- [x] 2.2 `/kit:ready`: reuse first for changes that name UI files (D8), the first-run offer once, and the Reuse section through `reuse`
- [x] 2.3 `/kit:verify`: the design check inside the UI review step (D5), sorting near-copies with fix now or loose end for ones outside the change, advisory only
- [x] 2.4 Eval cases for `/kit:design-system`, and for reuse first in ready and the design check in verify

## 3. Trial

- [ ] 3.1 Calibrate D2 on the Acme copy in `../temp`: the shortlist finds the colour choosers and the two title editors, with about 10 groups or fewer. Record the numbers in `evals/trials/design-system-trial.md`
- [ ] 3.2 Run the first run on the Acme copy end to end and measure its tokens. Then one UI change there through ready and verify, measuring tokens for that pair
- [ ] 3.3 Trial jscpd on the Acme copy (pasted code between components, noise, time) and record the verdict and evidence in `toolkit.yaml` (`npm run registry`). Adopt it into the shortlist only on a good result and the user's yes

## 4. Release pieces

- [ ] 4.1 Smoke steps for `components`, `shortlist`, `check` and `reuse`
- [ ] 4.2 README (skill row), CHANGELOG under 2.4.0, plugin version 2.4.0
