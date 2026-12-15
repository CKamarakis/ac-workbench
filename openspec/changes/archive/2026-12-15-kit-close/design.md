# Design

## Context

- After an archive the user asks by hand for: roadmap, docs page, report, commit, merge back, push, worktree removal (note 2026-11-09).
- Pieces that exist today:
  - The archive gate's after-archive message (`hooks/archive-gate.mjs` `reminder()`) asks about rebuilding the docs page.
  - The roadmap skill offers to tick a task after an archive.
  - The routing block (`scripts/lanes.mjs`) offers the fast-forward merge back after verify and worktree removal after the merge.
  - `next.mjs` reminds about a worktree left after an archive.
  - `/kit:report` and `report.mjs` (change-reports, kit 2.1.0) draft and keep reports.
- OpenSpec 2.3 lifecycle actions (openspec.dev/docs/lifecycle-actions, read 2026-12-06):
  - They live in `openspec/config.yaml` under `lifecycle.actions` and `lifecycle.triggers`.
  - Hooks include `change.archive.completed`. Modes are `auto` and `suggest`.
  - The agent receives them through `openspec instructions archive --json`, which the archive skill reads. The plain CLI `openspec archive` runs no actions.
  - They are agent instructions only: not enforced, not tracked.
  - Validation is strict: one bad entry disables the whole `lifecycle:` block.
  - An action's instructions can start a skill by name: checked 2026-12-06 (task 1.1, see Risks).

## Goals / Non-Goals

**Goals:**
- One command (or none, with the action) finishes a change.
- Nothing leaves the machine without one yes.
- The kit never edits machine-wide settings.

**Non-Goals:**
- Releases and tags (`/kit:close` pushes branches only).
- Pull requests.
- Running the tests again: verify already did.
- Undoing a push.

## Decisions

- **D1 A kit step, started by OpenSpec where it can.**
  - The work lives in `/kit:close` (skill) and `close.mjs` (facts and git checks, zero dependencies), so it is tested with the kit and works on every OpenSpec 2.x.
  - The lifecycle action only starts it.
  - Alternative: put all the steps in the action's instructions. Rejected: untested, unversioned prose in each project's config, and one mistake there disables every action.
- **D2 Action text and mode.**
  - Action id `kit-close`, trigger `change.archive.completed`, mode `suggest`. The instructions say: run `/kit:close` for the archived change (use the Skill tool with skill `kit:close`), passing the change name; if the kit isn't installed, skip. Both names are in the text because that's the wording task 1.1 tested.
  - `suggest` (user's choice at ready, decision D1): OpenSpec asks "run close?" after each archive, then close asks its one question before anything outward. Two questions per archive, in exchange for never starting close unasked. `auto` was the alternative.
  - Checked in task 1.1 (see Risks): the archive skill offers the action after the move and, on a yes, starts the named skill with the change name.
- **D3 The archive gate's message becomes the fallback.**
  - The message after an archive now suggests `/kit:close` instead of the docs rebuild.
  - It also covers a plain `openspec archive` from the CLI, which runs no actions.
  - When the config holds the `kit-close` action, the message says to suggest close only if the archive workflow didn't already offer it. The hook sees only the command: it can't tell an `openspec archive` run inside the archive skill (which offers the action) from one run alone. Changed at build; the plan had the message silent then, which would have missed the plain CLI archive.
- **D4 Order: write locally, then one question.**
  - Order: roadmap, docs, report, one commit, then the question, merge (`--ff-only`), push, `git worktree remove` + `git branch -d`.
  - The roadmap and docs go into the archive's commit (this repo's rule: roadmap and OpenSpec in one commit).
  - The worktree can only go after the merge (git refuses otherwise).
  - In a worktree, the merge and removal run from the main checkout after `ExitWorktree`. A worktree-isolated session can't run git there (seen 2026-12-01).
- **D5 Push target, by precedence.** What gets pushed is the branch the work ends up on (the base after a merge back, else the current branch). It goes to the remote branch named in the request, then `close.push_to` in `.claude/kit.json`, then the pushed branch's upstream (`git push <remote> <branch>:<target>`).
  - Flexible on purpose: one person pushes `main`, another `dev`, and a one-off "push to xyz" overrides both.
  - The question always names both. Remote = the upstream's remote, else `origin`.
  - Changed at verify (V3, C4): the plan pushed a local branch of the named name, which in a worktree close doesn't hold the work. When the merge back can't fast-forward, nothing is pushed (V4, C7), since the base doesn't have the work yet.
- **D6 `.claude/kit.json` read from the project at or above the session's folder** (2.0.1 rule), so a worktree without its own stamp uses the main checkout's settings.
- **D7 Report visibility.**
  - `gh repo view --json visibility` on the `origin` remote gives public or private. No `gh`, no GitHub remote or an error gives "unknown", and the kit still asks.
  - **Local:**
    - `.gitignore` gets `openspec/changes/**/report.md` and `knowledge/reports/`.
    - The docs page is built without the Reports tab.
    - The reports-only page (from change-reports) holds them.
  - Alternative: keep reports in the committed docs page but out of git as files. Rejected: the page would leak them.
- **D8 New phase `finish`** in `toolkit.yaml`, owned by `/kit:close`. `close` stays OpenSpec's archive (one owner per phase, spec: skill-routing). It sits after `docs` (`close, docs, finish`), because skill-routing places `docs` right after `close` and a test holds that order.
- **D10 Close never blocks on the flow** (user, at verify 2026-12-07).
  - Close runs whenever the user asks: right after an archive, on a change that skipped verify or archive, or on a small fix with no OpenSpec change (it then closes the branch alone).
  - Skipped verify or archive: it names them and asks once, "do them first (recommended), or close anyway", the way `/kit:ready` is recommended before apply. "Close anyway" carries on without more comment.
  - The summary ends with "Left for you": the skipped steps, open decisions and other uncommitted files, named once, never asked.
  - Close never runs verify or tests itself.
  - Alternative: block the outward steps until verify passes (the plan). Rejected by the user: the kit recommends the flow and leaves the choice to them.
- **D11 Kit settings travel with the close.** `.claude/kit.json`, and a `.gitignore` change made only of the kit's reports lines, count as the close's own files, so the first report keep's setting is committed and doesn't block the worktree removal (C5). The `reports` setting is read from the main checkout when the worktree's stamp lacks it, like close's other settings (D6, V7).
- **D9 Ships in kit 2.1.0.** No version bump. It lands before the 2.1.0 release, with its CHANGELOG lines under 2.1.0.

## Risks / Trade-offs

- [The action might not start a skill] → Checked 2026-12-06 (task 1.1) with OpenSpec 2.3.0 in a throwaway project in `../temp`:
  - The config had a `change.archive.completed` action in `suggest` mode: "Run /close-probe for the archived change (use the Skill tool with skill close-probe), passing the change name".
  - A headless `claude -p "/openspec-archive-change add-x"` archived the change, then offered "Finish the change with the kit".
  - On "yes, run it" the agent ran the probe skill, which wrote `close-probe-ran.txt` containing `add-x`.
  - The kit's action uses the same wording with `kit:close`. Not checked: a plugin skill (`kit:close`) rather than a project skill; it goes through the same Skill tool.
- [Lifecycle actions are agent instructions, not guaranteed] → The archive gate's message (D3) is the safety net for a plain CLI archive.
- [The `kit-close` action needs OpenSpec 2.3] → Older 2.x projects keep the D3 message; nothing breaks.
- [A `lifecycle:` block the kit writes badly disables the user's own actions] → The planned config is checked with `openspec lifecycle actions` before writing. Only the layout the kit writes itself (keys at 2 spaces, action ids at 4, trigger items as `    - `) is extended. Any other layout is a "by hand" note, never rewritten, and the kit's other config fixes still go ahead (V8, C1, C2).
- [Merge back in a worktree needs the main checkout's branch free of edits that the merge would overwrite] → `--ff-only` refuses. Close names the files and stops before the push.
- [This change MODIFIES change-reports, which isn't archived yet] → Build and archive this change only after change-reports is archived and merged.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-06. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | changes the archive-gate hook's message, /kit:start's OpenSpec config output, the .claude/kit.json format and /kit:report's keep step |
| Undo | low | reverting the commits undoes it fully; the build writes nothing outside the repo |
| Safety | high | touches the blocking archive-gate hook and adds git pushes (network writes) |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge

<!-- kit-safeguards-data {"date":"2026-12-06","ratings":{"reach":{"level":"high","why":"changes the archive-gate hook's message, /kit:start's OpenSpec config output, the .claude/kit.json format and /kit:report's keep step"},"undo":{"level":"low","why":"reverting the commits undoes it fully; the build writes nothing outside the repo"},"safety":{"level":"high","why":"touches the blocking archive-gate hook and adds git pushes (network writes)"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"]} -->
