# Decisions: github-issue-fixes

Written by the kit (`decisions.mjs`); edits to this table are overwritten.

open: 0
readiness check: 2026-11-29 at 0f5493b (2 items)

| Id | Kind | Question or finding | From | Options | Status | Answer | Written to | Dates |
|---|---|---|---|---|---|---|---|---|
| D1 | confirm | How to prove the hook sees the worktree folder after EnterWorktree (the temporary logging hook was refused by the auto-mode safety check) | openspec/changes/github-issue-fixes/tasks.md:5 | **You approve the temporary probe hook** (recommended) / Build a fallback that doesn't rely on cwd / Later | decided | Probe approved and run: hook cwd = worktree, CLAUDE_PROJECT_DIR = main checkout | openspec/changes/github-issue-fixes/design.md | opened 2026-11-28, decided 2026-11-28 |
| D2 | gap | Where 'maybe' scenarios go in the report's summary line (N with a test, M by hand, K without a test) | openspec/changes/github-issue-fixes/specs/quality-gates/spec.md:43 | **Own count: K without a test (J maybe)** (recommended) / Count them as with a test / Later | decided | Count maybe as with a test, showing how many are maybe | openspec/changes/github-issue-fixes/specs/quality-gates/spec.md | opened 2026-11-28, decided 2026-11-28 |

<!-- kit-decisions-data {"change":"github-issue-fixes","next":3,"items":[{"id":"D1","kind":"confirm","text":"How to prove the hook sees the worktree folder after EnterWorktree (the temporary logging hook was refused by the auto-mode safety check)","from":"openspec/changes/github-issue-fixes/tasks.md:5","status":"decided","dates":{"opened":"2026-11-28","decided":"2026-11-28"},"options":["You approve the temporary probe hook","Build a fallback that doesn't rely on cwd","Later"],"recommended":"You approve the temporary probe hook","answer":"Probe approved and run: hook cwd = worktree, CLAUDE_PROJECT_DIR = main checkout","written":"openspec/changes/github-issue-fixes/design.md"},{"id":"D2","kind":"gap","text":"Where 'maybe' scenarios go in the report's summary line (N with a test, M by hand, K without a test)","from":"openspec/changes/github-issue-fixes/specs/quality-gates/spec.md:43","status":"decided","dates":{"opened":"2026-11-28","decided":"2026-11-28"},"options":["Own count: K without a test (J maybe)","Count them as with a test","Later"],"recommended":"Own count: K without a test (J maybe)","answer":"Count maybe as with a test, showing how many are maybe","written":"openspec/changes/github-issue-fixes/specs/quality-gates/spec.md"}],"readyAt":{"date":"2026-11-29","commit":"0f5493b","items":2}} -->
