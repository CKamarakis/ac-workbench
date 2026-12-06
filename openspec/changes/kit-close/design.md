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
  - Whether an action's instructions can start a skill by name is **unverified**.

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
  - Action id `kit-close`, trigger `change.archive.completed`, mode `auto`. The instructions say: run `/kit:close <change>`; if the kit isn't installed, skip.
  - `auto`, because close asks its own one question before anything outward. With `suggest` the user would be asked twice.
  - Task 1.1 checks in a throwaway project that the archive skill really starts `/kit:close` from that text. If it doesn't, the fallback is spelling out "use the Skill tool with skill kit:close". If that fails too, the archive gate's message (D3) is the only trigger, and we tell the user.
- **D3 The archive gate's message becomes the fallback.**
  - The message after an archive now suggests `/kit:close` instead of the docs rebuild.
  - It stays silent when the config holds the `kit-close` action, so the user isn't told twice.
  - It also covers a plain `openspec archive` from the CLI, which runs no actions.
- **D4 Order: write locally, then one question.**
  - Order: roadmap, docs, report, one commit, then the question, merge (`--ff-only`), push, `git worktree remove` + `git branch -d`.
  - The roadmap and docs go into the archive's commit (this repo's rule: roadmap and OpenSpec in one commit).
  - The worktree can only go after the merge (git refuses otherwise).
  - In a worktree, the merge and removal run from the main checkout after `ExitWorktree`. A worktree-isolated session can't run git there (seen 2026-12-01).
- **D5 Push target, by precedence.** The branch named in the request, then `close.push_to` in `.claude/kit.json`, then the current branch's upstream.
  - Flexible on purpose: one person pushes `main`, another `dev`, and a one-off "push to xyz" overrides both.
  - The question always names the target. Remote = the upstream's remote, else `origin`.
- **D6 `.claude/kit.json` read from the project at or above the session's folder** (2.0.1 rule), so a worktree without its own stamp uses the main checkout's settings.
- **D7 Report visibility.**
  - `gh repo view --json visibility` on the `origin` remote gives public or private. No `gh`, no GitHub remote or an error gives "unknown", and the kit still asks.
  - **Local:**
    - `.gitignore` gets `openspec/changes/**/report.md` and `knowledge/reports/`.
    - The docs page is built without the Reports tab.
    - The reports-only page (from change-reports) holds them.
  - Alternative: keep reports in the committed docs page but out of git as files. Rejected: the page would leak them.
- **D8 New phase `finish`** after `close` in `toolkit.yaml`, owned by `/kit:close`. `close` stays OpenSpec's archive (one owner per phase, spec: skill-routing).
- **D9 Ships in kit 2.1.0.** No version bump. It lands before the 2.1.0 release, with its CHANGELOG lines under 2.1.0.

## Risks / Trade-offs

- [Lifecycle actions are agent instructions, not guaranteed] → The archive gate's message (D3) is the safety net for a plain CLI archive.
- [The `kit-close` action needs OpenSpec 2.3] → Older 2.x projects keep the D3 message; nothing breaks.
- [A `lifecycle:` block the kit writes badly disables the user's own actions] → The planned config is checked with `openspec lifecycle actions` before writing. A block it can't safely extend is a conflict, never rewritten.
- [Merge back in a worktree needs the main checkout's branch free of edits that the merge would overwrite] → `--ff-only` refuses. Close names the files and stops before the push.
- [This change MODIFIES change-reports, which isn't archived yet] → Build and archive this change only after change-reports is archived and merged.
