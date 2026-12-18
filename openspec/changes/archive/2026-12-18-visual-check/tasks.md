# Tasks

## 1. Script

- [x] 1.1 `visual.mjs offer`: `ask` or `no` with a reason from `webUi` and the files `design.md` and `tasks.md` name (D3), with tests for web-ui with UI files, web-ui with only non-UI files, web-ui naming no files, and a non-web-ui project
- [x] 1.2 `visual.mjs page`: build `visual/index.html` from `visual/manifest.json` (screens with desktop and phone pictures and captions, fixes, mismatches), escaping text, and print its path, with tests
- [x] 1.3 `visual.mjs list`, `keep` (at most 3, only names in the working folder, copies into `pictures/`) and `visibility` (gh, unknown counts as public), with tests
- [x] 1.4 `.gitignore` block gains `openspec/changes/**/visual/`, and `/kit:start` re-sync adds it to existing projects, with a test

## 2. Skill and routing

- [x] 2.1 New skill `/kit:visual-check` (dev server, login like the browser check, desktop and phone pictures, fix layout, ask about taste, report mismatches, results page, can't-run case), and eval cases for it
- [x] 2.2 Routing rule in `lanes.mjs` (D8), and a test that the routing block has it
- [x] 2.3 `/kit:close`: keep step before the commit (list, public warning, multi-select of up to 3, `keep`), `close.mjs facts` reports working pictures, with tests and an eval case

## 3. Trial

- [x] 3.1 Trial on a copy of Acme in `../temp`: two changes that build screens. Record found and fixed mistakes, picture sizes, tokens and minutes per check in `evals/trials/`. Acme details stay in `private/`
- [x] 3.2 Trial a change with no screen: no question, no pictures (offer run on all 89 Acme changes. No live session: Acme has no change without a screen. The "no" path is covered by tests, evals and smoke. See evals/trials/visual-check-acme.md)

## 4. Release pieces

- [x] 4.1 Smoke steps for `visual.mjs offer`, `page` and `keep`
- [x] 4.2 README (skill row, words) and CHANGELOG under 2.2.0, plugin version stays 2.2.0
