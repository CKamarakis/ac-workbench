---
title: Capture in a worktree saves the note in the main folder
date: 2026-10-31
tags:
  - capture
  - worktree
source: text
---

**Problem.** `/kit:capture` run inside a git worktree saves the note in the worktree folder. It doesn't show in the main folder, and it's lost if the worktree is removed before it's merged.

**Fix idea.** Detect a worktree (`git rev-parse --git-common-dir` differs from `--git-dir`) and save the note to the main folder's `knowledge/notes/` instead. An untracked note there survives branch switches. Say in the reply where it was saved.

**Rejected alternative.** Found in Acme on 2026-10-31: a session suggested committing and pushing every note straight to main from the worktree. Turned down: fragile (it drags unfinished code along or needs a cherry-pick) and against the commit-on-a-branch rule.

**Unverified.** An untracked note in the main folder with the same name as a tracked file on another branch would block a branch switch there.
