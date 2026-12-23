# Tasks

## 1. Read the full text (D1, D2, D3)

- [x] 1.1 Tests first in `tests/kit/design-system.test.mjs`: a fixture with a map DESIGN.md (marker, frontmatter, 3 entries' names) and `.impeccable/design-full.md` (the 3 entries with `@` file lines). status says usable, check finds 3 entries and resolves stale references from the project folder, shortlist reads Kept apart from the full file, stories and registered match by the full file's entries. Plus a marker without the full file: DESIGN.md is read and the missing file is named.
- [x] 1.2 `designSource(dir)` in `plugins/kit/scripts/design-system.mjs`, and use it in `check()` and `shortlist()`. The CLI's status and check print `DESIGN.md: compacted, full text in .impeccable/design-full.md` when compacted, and the missing-file line when the marker has no full file.
- [x] 1.3 Eval case in `evals/design-system/cases.yaml` for a compacted project (status and check output).

## 2. The component page (D4)

- [x] 2.1 `templates/storybook/design-md.ts` uses the full file when DESIGN.md is the map (glob, eager, `?raw`). A test of `sectionOf` with the full text.
- [x] 2.2 Trial on `../temp/impeccable-41320-trial` (compacted): the Storybook build shows the Buttons section. If Vite's glob skips the dot folder, switch to the fallback in D4 and record it in design.md.

## 3. Skills (D5, D6)

- [x] 3.1 `skills/design-system/SKILL.md`: edits go to the full text wherever it is, the one-line note about Impeccable's map after an edit to a compacted file, the companion refresh offer, and the large-file note explained. Never compact, never turn off `stalenessCheck`, never stamp.
- [x] 3.2 `skills/verify/SKILL.md`: the design check reads the full text, and the refresh offer after registration or recording Local on purpose.
- [x] 3.3 The registration line in `scripts/lanes.mjs`: the entry goes into the full text, then the refresh offer. Update `tests/kit/lanes.test.mjs` if it checks the line.
- [x] 3.4 Evals for the refresh offer and the large-file note (design-system and verify).

## 4. Registry, trial and release

- [x] 4.1 `toolkit.yaml` Impeccable `install_note`: `impeccable telemetry off|status` replaces `setup off`, plus agent installs are opt-in only since 4.13.13/14 (daily install report unverified). Then `npm run registry`.
- [x] 4.2 Trial on the compacted copy: status, check, shortlist and stories find all 22 entries, the linter still passes on the map, and a companion-only `/impeccable document` refresh clears doctor's `design-sidecar-stale`. Notes in `evals/trials/impeccable-4.13.20-trial.md` (Acme only).
- [x] 4.3 Kit 2.6.1: `plugin.json`, CHANGELOG, README version. `npm test`, `npm run evals`, `npm run smoke`.

## Workflow follow-up

- `/kit:verify`, archive, `/kit:close`, then tag v2.6.1 and `gh release create` on the user's yes.
- Post the Impeccable issue (draft in the plan) only on the user's yes.
