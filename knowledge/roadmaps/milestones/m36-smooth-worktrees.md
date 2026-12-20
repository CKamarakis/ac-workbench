---
id: M36
title: Smooth worktrees
status: active
changes:
  - smooth-worktrees
---

One kit step sets up a worktree (dependencies, env file, generated types) and removes it safely on Windows, the archive gate reads the worktree, and long requirements are caught in ready

## Tasks

- [ ] T1 One script sets up a worktree (dependencies, env file, generated types) and removes it safely on Windows
- [ ] T2 The archive gate reads the verify report in the worktree and matches only the archive command (kit issues #1 and #4)
- [ ] T3 /kit:ready runs openspec validate --strict so long requirements are split before the build

## Notes

Now: Built (smooth-worktrees): script, skill, gate, ready, close and verify use the script and .kit-tmp/ (isolation checked). Left: verify, archive
