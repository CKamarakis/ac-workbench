# Tasks

Start after `kit-close` is merged and 2.1.0 is released (design Risks).

## 1. Gaps in prd-check

- [x] 1.1 In `plugins/kit/scripts/knowledge.mjs`, add `gaps` to `readPrd` (design D1, D2): main sections per file type, kinds `missing`, `empty` and `template`, only for Draft, Review and Ready. Verify with `tests/kit/knowledge.test.mjs` cases for "Empty section", "Template text left in", "Section missing", "Part checked for its own sections", "PRD split into parts", "Filled PRD" and "PRD already being built".
- [x] 1.2 Print `GAP` lines in `prd-check` (text and `--json`), with the exit code unchanged. Verify with a CLI test for the exit code, and one for "Listing unchanged" that compares `list` output with and without gaps.
- [x] 1.3 Run `prd-check` on this repo's own PRDs. Verify that every PRD is still `ok` and that any gap reported is a real one.
- [x] 1.4 Add cases to `evals/prd/cases.yaml` for a gap that is reported with exit 0 and for a filled PRD with none. Verify with `npm run evals`.

## 2. Evidence check

- [x] 2.1 Add the evidence check to `plugins/kit/skills/prd/SKILL.md` after the draft is shown (before the open questions step) and after an update to Problem, Users or Goals (design D3). Verify by running the skill in a throwaway project in `../temp` for "No evidence in the notes", "The user's own experience counts" and "User goes on", and record the results in `evals/trials/`.

## 3. Fresh review

- [x] 3.1 Write `plugins/kit/agents/prd-reviewer.md` in our own words: tools Read, Grep and Glob, the seven angles, the output shape and the cap (design D4-D6). Verify with an eval case that checks the tools line and the seven angles, and that no sentence comes from PM-OS.
- [x] 3.2 Add the review to `/kit:prd`: the offer before Ready, the direct request, showing the findings, the multi-select, and kept findings into Open questions (design D7). Add "challenge this PRD" to the skill's description. Verify in the throwaway project for "Offered before Ready", "Declined", "Asked for directly", "Some kept", "None kept", "Reviewer fails once" and "Second failure".
- [x] 3.3 Write the two trial PRDs and the list of five planted holes before any run (design D8). Run the reviewer three times on each. Verify against the bar in D8 and record every run, with tokens, in `evals/trials/`. If it misses the bar, change the agent's instructions and run all six again.

- [x] 3.4 Add `prd-snapshot` to `knowledge.mjs` (design D11): copies a PRD or part to `knowledge/archive/prds/<path>-before-review-<date>.md`, adds a number if the name exists, and appends the findings marked kept or dropped. Call it from the skill once per review, just before the first change to a main section. Verify with `tests/kit/knowledge.test.mjs` cases for the name, the number, the findings block and "Copy is not listed as a PRD", and in the throwaway project for "Requirements change after a review", "Only open questions change" and "Second big change in the same review".

## 4. Release

- [x] 4.1 Update the README and the CHANGELOG, and bump the plugin version to 2.2.0. Verify that `plugin.json` and the CHANGELOG show the same version.
- [x] 4.2 Add a smoke step for a gap in `prd-check`. Verify that `npm test` and `npm run smoke` pass.
