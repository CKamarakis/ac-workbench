# Tasks

Build after change-reports is archived and merged into main (design Risks).

## 1. Check the trigger first

- [x] 1.1 In a throwaway kit project in `../temp` with OpenSpec 2.3, add the `kit-close` lifecycle action (design D2) and archive a verified change with `/openspec-archive-change`. Verify whether the agent starts `/kit:close`; if not, try the "use the Skill tool with skill kit:close" wording. Record the result in `design.md` Risks, and if neither works, drop the action part (tasks 4.x) and tell the user before going on.

## 2. Close facts and git checks

- [x] 2.1 Add `plugins/kit/scripts/close.mjs` with `facts --dir . [--change <name>] [--push-to <branch>] --json`: the change (named, or archived last), archived or not, verify result, uncommitted files split into the close's own and others, worktree and its branch, base branch, fast-forward possible, push target by precedence and its remote, docs page, roadmap link, report kept. Verify with `tests/kit/close.test.mjs` cases for the scenarios "Change not archived yet", "Last archived change by default", "Nothing to merge", "Target named in the prompt", "No remote", "Other uncommitted files" and "Base branch moved on" (temp git repos in `../temp`-style fixtures).
- [x] 2.2 Add `close.mjs summary` input/format for the end summary. Verify with a test for "Summary after a full close".

## 3. The /kit:close skill

- [x] 3.1 Write `plugins/kit/skills/close/SKILL.md`. Steps follow design D4: facts first, the roadmap (existing `roadmap.mjs` commands), the docs page (`docs.mjs build`), `/kit:report` when none is kept, one commit, then the ONE question, then the merge (`ExitWorktree` first in a worktree), push, and worktree removal (never forced), then the summary and `/kit:next`. Verify with `evals/close/cases.yaml` cases for "Steps in a fixed order", "User says no" and "Untracked file in the worktree", run with `npm run evals`.
- [x] 3.2 `toolkit.yaml`: phase `finish` after `docs` (`close, docs, finish`), owned by `/kit:close` (design D8), then `npm run registry`. Update the routing line in `lanes.mjs` (merge back and worktree removal now point to `/kit:close`), and the golden fixture. Verify with `tests/kit/lanes.test.mjs`.

## 4. Starting close

- [x] 4.1 In `start-plan.mjs`, plan the `kit-close` lifecycle action for OpenSpec ≥ 2.3, add it to an existing `lifecycle:` block, or show a conflict (design D2, risks). Verify with `tests/kit/start-plan.test.mjs` cases for "New project on OpenSpec 2.3", "OpenSpec 2.2", "User has their own action" and "Re-sync with the action already there", and that the planned config passes `openspec lifecycle actions` in the smoke test.
- [x] 4.2 In `archive-gate.mjs` `reminder()`, suggest `/kit:close` instead of the docs rebuild, with a conditional wording when the config holds the `kit-close` action (design D3, changed at build). Verify with hooks tests for "Project with a docs page", "Project without docs" and "Close action configured".

## 5. Report visibility

- [x] 5.1 In `report.mjs keep`, read `reports` from `.claude/kit.json`. Without it, return a `visibility` fact (public, private or unknown, via `gh repo view --json visibility`) and refuse to write until a `--reports commit|local` answer is given and saved. Update the report skill to ask once. Verify with report tests for "Public repo, first keep", "Setting already saved" and "No GitHub remote".
- [x] 5.2 With `reports: local`: add the `.gitignore` lines, build the docs page without the Reports tab, and build `knowledge/reports/index.html` with them (design D7). Verify with a test for "Local reports in a project with living docs".

## 6. Release

- [x] 6.1 Add smoke steps: close facts on an archived change, and the start plan's lifecycle block passing `openspec lifecycle actions`. Run `npm test` and `npm run smoke`.
- [x] 6.2 Add the `/kit:close` and report-visibility lines to the 2.1.0 CHANGELOG entry (no version bump, design D9), and mention `/kit:close` in the README's happy path.

## 7. Verify fixes

- [x] 7.1 Close never blocks on the flow (design D10): any change or none, skipped verify or archive asked once, "Left for you" in the summary, archived-in-a-worktree from the main checkout. Verify with close tests "Change not archived yet", "Close anyway", "Small fix without a change", "Archived in a worktree, close run from the main checkout" and "Open decisions left", and the close evals.
- [x] 7.2 Push the work to the named branch (`<branch>:<target>`), no push when the merge back can't fast-forward, no leading `-` in a branch name (D5, V3-V6, C4, C7, S1). Verify with close tests "Target named in the prompt" and "Base branch moved on".
- [x] 7.3 Kit settings in the close commit, reports setting from the main checkout (D11, C3, C5, V7), docs page path as docs.mjs writes it (C6). Verify with close test "Other uncommitted files" and report test "a worktree reads the main checkout's reports setting".
- [x] 7.4 Lifecycle block: only the kit's own layout extended, other config fixes still applied (V8, C1, C2). Verify with start-lifecycle tests for 4-space keys, a same-indent triggers list and a block the kit can't extend.
- [x] 7.5 Small things: summary names the merge and the removed worktree (V1), "not pushed: no remote" (V2), gh timeout named (C8), `.gitignore` keeps the user's own lines and CRLF (C8), no `branch -d null` (C9), no semicolons in new text (C10).

