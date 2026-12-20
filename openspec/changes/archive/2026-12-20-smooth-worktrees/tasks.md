# Tasks

## 1. Worktree script (M36 T1)

- [x] 1.1 Write `plugins/kit/scripts/worktree.mjs` with `add`, `setup` and `remove` (design D1 to D5), zero dependencies, with the usage at the top. Verify with new `tests/kit/worktree.test.mjs` cases for "New worktree for a change", "Project without package.json", "Same lockfile", "Lockfile changed" (install command stubbed), "Env file already in the worktree", "Tracked env file", "Typegen fails" and "Diff saved in the worktree", in throwaway repos under `../temp`.
- [x] 1.2 Verify removal with tests for "Untracked file", "Session inside the worktree" and "Branch not merged".
- [x] 1.3 Verify that removing a junction never deletes the main checkout's `node_modules`: a test checks a marker file in the target is still there after `remove`.
- [x] 1.4 Verify long paths: a test creates a `.next` path over 260 characters with Node and checks `remove` deletes it ("Clean worktree with a linked node_modules"). Record the result in design D5 and drop "unverified" if it passes.
- [x] 1.5 Check with a real `EnterWorktree` session that isolation allows writing `.kit-tmp/kit-review.diff` (done in this change's own worktree, entered with `EnterWorktree`). Record the result in design D4. If refused, switch D4 to the session scratchpad before task 3.1.

## 2. Archive gate (M36 T2)

- [x] 2.1 In `plugins/kit/hooks/archive-gate.mjs`, read quoted text and heredoc bodies only for a shell taking a script (design D6). Verify with `tests/kit/hooks.test.mjs` cases "Archive named in a note", "Search and heredoc" and "Archive through a shell", and that every existing archive-gate test still passes.

## 3. Routing and ready (M36 T1, T3)

- [x] 3.1 Update the worktree sentence in `plugins/kit/scripts/lanes.mjs` to name `/kit:worktree` for setup and removal, and `.kit-tmp/` (spec: skill-routing "Worktree skill in the routing block"). Update `tests/kit/fixtures/routing-block.golden.md` and verify with `tests/kit/lanes.test.mjs`.
- [x] 3.2 In `plugins/kit/skills/ready/SKILL.md`, change only step 8 so validation runs every time and long requirements are split (design D7). Verify with `npm run evals` for the ready skill.
- [x] 3.3 Add the `/kit:worktree` skill (design D8), `evals/worktree/cases.yaml` and a README row. Verify with `npm run evals` for the worktree skill.

## 4. Checks

- [x] 4.1 Run `npm test`, `npm run evals` and `npm run smoke:check`, and report what they say.
- [x] 4.2 Fix the M35 loose ends here, on the user's word (design D9): the close skill removes with `worktree.mjs remove`, the close summary and the `/kit:next` reminder name `/kit:worktree`, and the verify skill saves a large diff to `.kit-tmp/kit-review.diff`. Verify with `tests/kit/close.test.mjs`, `tests/kit/next.test.mjs` and `npm run evals` for close.

## Workflow follow-up

- `/kit:verify`, then archive. Merge `m36-smooth-worktrees` into main only when the user says. No version bump or CHANGELOG here.
