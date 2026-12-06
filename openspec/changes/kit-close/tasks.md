# Tasks

Build after change-reports is archived and merged into main (design Risks).

## 1. Check the trigger first

- [ ] 1.1 In a throwaway kit project in `../temp` with OpenSpec 2.3, add the `kit-close` lifecycle action (design D2) and archive a verified change with `/openspec-archive-change`. Verify whether the agent starts `/kit:close`; if not, try the "use the Skill tool with skill kit:close" wording. Record the result in `design.md` Risks, and if neither works, drop the action part (tasks 4.x) and tell the user before going on.

## 2. Close facts and git checks

- [ ] 2.1 Add `plugins/kit/scripts/close.mjs` with `facts --dir . [--change <name>] [--push-to <branch>] --json`: the change (named, or archived last), archived or not, verify result, uncommitted files split into the close's own and others, worktree and its branch, base branch, fast-forward possible, push target by precedence and its remote, docs page, roadmap link, report kept. Verify with `tests/kit/close.test.mjs` cases for the scenarios "Change not archived yet", "Last archived change by default", "Nothing to merge", "Target named in the prompt", "No remote", "Other uncommitted files" and "Base branch moved on" (temp git repos in `../temp`-style fixtures).
- [ ] 2.2 Add `close.mjs summary` input/format for the end summary. Verify with a test for "Summary after a full close".

## 3. The /kit:close skill

- [ ] 3.1 Write `plugins/kit/skills/close/SKILL.md`. Steps follow design D4: facts first, the roadmap (existing `roadmap.mjs` commands), the docs page (`docs.mjs build`), `/kit:report` when none is kept, one commit, then the ONE question, then the merge (`ExitWorktree` first in a worktree), push, and worktree removal (never forced), then the summary and `/kit:next`. Verify with `evals/close/cases.yaml` cases for "Steps in a fixed order", "User says no" and "Untracked file in the worktree", run with `npm run evals`.
- [ ] 3.2 `toolkit.yaml`: phase `finish` after `close`, owned by `/kit:close` (design D8), then `npm run registry`. Update the routing line in `lanes.mjs` (merge back and worktree removal now point to `/kit:close`), and the golden fixture. Verify with `tests/kit/lanes.test.mjs`.

## 4. Starting close

- [ ] 4.1 In `start-plan.mjs`, plan the `kit-close` lifecycle action for OpenSpec ≥ 2.3, add it to an existing `lifecycle:` block, or show a conflict (design D2, risks). Verify with `tests/kit/start-plan.test.mjs` cases for "New project on OpenSpec 2.3", "OpenSpec 2.2", "User has their own action" and "Re-sync with the action already there", and that the planned config passes `openspec lifecycle actions` in the smoke test.
- [ ] 4.2 In `archive-gate.mjs` `reminder()`, suggest `/kit:close` instead of the docs rebuild, and stay silent when the config holds the `kit-close` action (design D3). Verify with hooks tests for "Project with a docs page", "Project without docs" and "Close action configured".

## 5. Report visibility

- [ ] 5.1 In `report.mjs keep`, read `reports` from `.claude/kit.json`. Without it, return a `visibility` fact (public, private or unknown, via `gh repo view --json visibility`) and refuse to write until a `--reports commit|local` answer is given and saved. Update the report skill to ask once. Verify with report tests for "Public repo, first keep", "Setting already saved" and "No GitHub remote".
- [ ] 5.2 With `reports: local`: add the `.gitignore` lines, build the docs page without the Reports tab, and build `knowledge/reports/index.html` with them (design D7). Verify with a test for "Local reports in a project with living docs".

## 6. Release

- [ ] 6.1 Add smoke steps: close facts on an archived change, and the start plan's lifecycle block passing `openspec lifecycle actions`. Run `npm test` and `npm run smoke`.
- [ ] 6.2 Add the `/kit:close` and report-visibility lines to the 2.1.0 CHANGELOG entry (no version bump, design D9), and mention `/kit:close` in the README's happy path.
