# Proposal

## Why

After every archive the user types the same follow-ups by hand: update the roadmap, rebuild the docs page, write the report, commit, merge the worktree back, push, remove the worktree. They dictated this on 2026-11-09 (`knowledge/notes/2026-11-09-after-archive-run-the-follow-up-steps-automatically.md`) and asked for it in kit 2.1.0. OpenSpec 2.3 now offers lifecycle actions, a supported way to start something right after an archive (openspec.dev/docs/lifecycle-actions).

Reports (`/kit:report`, kit 2.1.0) also raise a privacy question: in a public GitHub repo a kept report is readable by anyone, and the user wants to be asked whether reports go into git.

## What Changes

- **New `/kit:close`** (skill + `close.mjs`), run after an archive. In order:
  1. Checks: the change is archived, its verify passed (or was overridden), and which files are uncommitted.
  2. Roadmap: offers to tick the linked task and update Now (existing roadmap commands).
  3. Docs page: rebuilds it when the project uses the living docs.
  4. Report: offers `/kit:report` when the change has none.
  5. Commit: one commit with the archive, roadmap, docs and report.
  6. **One question** for the rest: "Merge `<branch>` into `<base>`, push `<target>`, remove the worktree?" (only the parts that apply).
  7. Merge back (fast-forward only), push, remove the worktree (never forced).
  8. A short summary of what happened, then `/kit:next`.
- **Push target:**
  - the branch the user names in the prompt ("close and push to dev"),
  - else `close.push_to` in `.claude/kit.json`,
  - else the current branch's upstream.
  - No remote: nothing is pushed, and the summary says so.
- **Starting it:**
  - With OpenSpec 2.3 or newer, `/kit:start` adds a lifecycle action to `openspec/config.yaml`: after an archive (`change.archive.completed`), run `/kit:close`.
  - Otherwise the archive gate's after-archive message suggests `/kit:close`. That message replaces today's "ask whether to rebuild the docs page".
- **Report visibility:**
  - At the first "keep" of a report in a project, the kit checks whether the GitHub repo is public. Then it asks once: commit reports, or keep them local.
  - The answer is saved as `reports` in `.claude/kit.json`.
  - Local means the reports are gitignored, and the committed docs page leaves them out; they go to a local reports page instead.

```
archive ──► lifecycle action (OpenSpec ≥ 2.3)  ─┐
        └─► archive-gate message (older)       ─┴─► /kit:close
              checks ► roadmap ► docs ► report ► commit
              ► ONE question ► merge back ► push ► remove worktree ► summary ► /kit:next
```

## Capabilities

### New Capabilities
- `change-close`: the after-archive close step - its order, the single question, push target, worktree removal, and its summary.

### Modified Capabilities
- `quality-gates`: "Docs page rebuild at archive" becomes a suggestion of `/kit:close` (which rebuilds the docs page).
- `project-starter`: `/kit:start` adds the after-archive lifecycle action when OpenSpec is 2.3 or newer.
- `change-reports`: report visibility asked once per project (public repo detection, commit or local). Depends on change-reports being archived first.

## Impact

- New: `plugins/kit/skills/close/SKILL.md`, `plugins/kit/scripts/close.mjs`, tests, evals, smoke steps.
- Changed: `hooks/archive-gate.mjs` (reminder), `scripts/start-plan.mjs` (lifecycle action in the config), `scripts/report.mjs` and `scripts/docs.mjs` / `docs-page.mjs` (visibility), `scripts/lanes.mjs` (routing line, close lane), `toolkit.yaml` (new phase `finish` after `close`, owned by `/kit:close`; `close` stays OpenSpec's archive).
- No new dependencies. Push uses git, visibility uses `gh` when present (without `gh` or a GitHub remote: "unknown", still asked).
- Ships in kit 2.1.0, no extra version bump.
