---
title: After archive, run the follow-up steps automatically
date: 2026-11-09
tags:
  - archive
  - workflow
source: voice
---

## The idea (user, dictated)

I want to extend the archive capability. I'm not sure how this would happen, so I want a suggestion. When we run `/opsx:archive`, it archives the change, and then I manually have to say: delete the worktree, run the roadmap again, run the docs again, merge and push. I don't want to run all of these every time; I want them done automatically.

- Sometimes there will be no worktree: figure that out. If there is one, decide whether to delete it; ask me if there are any concerns.
- Check whether the code is already pushed.
- At the end, tell me what happened: was there a worktree, was it deleted, the roadmap was run and updated, the docs ran (with a link to open the docs page), and whether it merged or not. Anything else relevant: suggest it.
- Offer my next options: `/kit:next` or `/kit:roadmap`.
- Any other ideas? Is my thinking wrong?

## Claude's comments

- **Order matters.** The worktree can only be removed after the merge (git refuses to remove an unmerged one). Order: roadmap -> docs -> commit -> merge to main -> push -> remove worktree -> report.
- **Push is the one step to confirm.** It publishes to a public repo, so ask one yes for "merge + push" rather than run it silently (unless the user wants it fully automatic).
- **Checks before merging:** the verify report passed; no uncommitted files left over; main hasn't moved ahead; the private-words hook passes.
- **Worth adding to the end report:** commit hash, tests and smoke result, loose ends offered, version bump if the kit changed.
- **Some of this exists already:** the kit offers worktree removal after the merge back (M17 T7, worktree-cleanup); the roadmap skill offers to tick a task after an archive. Not checked how much one "after archive" step can reuse.
- **Where it lives:** `/opsx:archive` is OpenSpec's skill, not the kit's, so this is likely a kit step that runs after it (a hook or the archive gate), not an edit to OpenSpec. Unverified.

## Status

Parked by the user on 2026-11-09: "let's leave it for now".
