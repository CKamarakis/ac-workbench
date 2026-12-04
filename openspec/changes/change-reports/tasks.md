# Tasks

## 1. Report facts (`report.mjs facts`)

- [x] 1.1 Create `plugins/kit/scripts/report.mjs` with `facts --dir . --change <name> [--json]`. It finds the change as active or archived, by name with or without the date, and errors when it finds none or more than one. Verify with `tests/kit/report.test.mjs`: active, archived by bare name, archived by dated name, missing, ambiguous.
- [x] 1.2 Count requirements per `## ADDED/MODIFIED/REMOVED/RENAMED` header and list the capabilities touched, by extending the delta parsing `verify.mjs` already does (design D3). Handle a change with `skip_specs: true`. Verify with tests for 6 ADDED + 7 MODIFIED across 9 capabilities and for no delta specs (spec: Facts collected without the AI).
- [x] 1.3 Add the verify result (pass, fail, overridden or missing, so the skill can apply D10), reviews, findings and their outcome (`verify.mjs readState`), decisions and answers (`decisions.mjs readDecisions`), and the change's commits (`git log` on the change folder). List the missing sources by name. Verify with tests for the same output on the same files twice, an older change without `decisions.md`, and one without `verify.md`.

## 2. Report file (`report.md`)

- [x] 2.1 Write `report.mjs keep --dir . --change <name> --file <draft.md> [--replace]`. It checks the front block (`change`, `date`, `mode`, `categories`), allows only the fixed category list plus the counted ones, writes `<change folder>/report.md`, and refuses to overwrite without `--replace`. Verify with tests for keep, refuse, replace, an unknown category refused, and keep into an archived folder (spec: Keep writes the report file, Report categories).
- [x] 2.2 Write `parseReport(text)`: front block, known sections by heading in mode order, decisions and findings tables, and unknown headings kept in place as plain text. Verify with tests for short, detailed, a hand-added `## My notes` section, and Markdown or `<script>` in the text being escaped on the page (spec: Report file format).
- [x] 2.3 Check that the archive still never looks for a report. Verify by adding a test to `tests/kit/hooks.test.mjs` where a change with a passing verify and no `report.md` is not blocked (spec: Reports are never required).

## 3. `/kit:report` skill

- [x] 3.1 Write `plugins/kit/skills/report/SKILL.md`. It picks the change, runs `facts --json` (an active change without a passing or overridden verify gets no draft, and the skill names `/kit:verify`: D10), drafts the short (default) or detailed report in the message in the spec's section order, and writes nothing. It takes corrections and redrafts; when the work itself is wrong, it names the step that fixes it and redrafts after (D11); on keep it confirms the suggested categories, writes the draft to the scratchpad, runs `keep` (asking before `--replace`) and then the page build. It never commits and never archives (D9). Verify by reading it against every `change-reports` scenario and by running `npm run evals`.
- [x] 3.2 Add `evals/report/cases.yaml`: draft only, a correction, keep, keep over an existing report, an archived older change, two active changes with none named, and "just archive" with no report mentioned. Verify that `npm run evals` lists them.
- [x] 3.3 Add a `report: /kit:report` phase to the kit's entry in `toolkit.yaml`, then run `npm run registry`. Update the routing block golden fixture and the lane tests. Verify with `npm test`.

## 4. Page: tabs, reports, search, links

- [x] 4.1 In `docs.mjs buildModel`, add `reports`: every `report.md` under `openspec/changes/` and `openspec/changes/archive/`, parsed, newest first, each with the capabilities it touched. Verify with `tests/kit/docs.test.mjs`.
- [x] 4.2 In `docs-page.mjs renderPage`, add the tab bar (Capabilities | Reports) and the Reports page. Each report gets short and detailed views with a per-report and an all switch, solid counted chips, outlined confirmed chips, category filters, and the "no reports yet" text naming `/kit:report`. Follow `mockup/index.html`. Verify with `tests/kit/docs-page.test.mjs` (spec: Reports tab).
- [x] 4.3 Add a search per tab over a `data-text` written by the build (D6). Reports search covers the report text, decisions and findings. Capabilities search covers names, titles, the intro and requirement names. Filters and search must work together. Verify with page tests for the `data-text` contents and a check in the page script (spec: Search on each tab).
- [x] 4.4 Link both ways: a report links to each capability's `#spec/<path>`, and history entries link to `#report/<change>` when a report exists. `show()` switches tabs from the anchor. Verify with page tests for both links and for a history entry without a report (spec: Reports and capabilities linked both ways).
- [x] 4.5 Add `report.mjs build`. Without `knowledge/docs/` it writes `knowledge/reports/index.html` with only the Reports tab, using the same renderer. With `knowledge/docs/` it runs the docs build, which removes an old `knowledge/reports/index.html` and says so (D12). Verify with tests that `knowledge/docs/` is never created and that both variants work offline with no network URLs (spec: Reports page without living docs).

## 5. Capability intro

- [x] 5.1 `parseNote` reads the `title:` front field and the `## In short`, `## You use it when` and `## Key points` sections. The page shows them above How it works, with the plain title in the tree and the spec name under it. A note without them shows as today. Verify with `tests/kit/docs.test.mjs` and `docs-page.test.mjs` (spec: Capability intro for a first-time reader).
- [x] 5.2 `docs.mjs scan` lists notes without a title or an In short section. Update `/kit:docs` (SKILL.md) to draft those sections in its existing per-draft or one-yes batch flow, with the section format added to step 4. Verify with a scan test and by reading the skill against the scenario (spec: Scan lists notes without an intro).

## 6. Smoke, release, this repo

- [x] 6.1 Add smoke steps to `tools/smoke.mjs`: facts, keep and build in the throwaway project without docs (reports-only page), then with docs (Reports tab). Verify that `npm run smoke` passes.
- [x] 6.2 Bump the kit to 2.1.0 in `plugin.json`, and add a CHANGELOG entry and a README section for `/kit:report` and the new tabs. Verify that `npm test` passes (the version tests).
- [x] 6.3 In this repo, draft the capability intros with `/kit:docs` and rebuild the page. Write the files only after the user says yes. Verify by opening `knowledge/docs/index.html` and checking it against the mock-up.

## Workflow follow-up

- `/kit:verify` first (a report needs a passing verify, D10).
- Then `/kit:report` on this change: the first real report. Then archive.
