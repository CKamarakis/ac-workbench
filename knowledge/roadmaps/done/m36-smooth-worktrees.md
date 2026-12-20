---
id: M36
title: Smooth worktrees
status: done
changes:
  - smooth-worktrees
---

One kit step sets up a worktree (dependencies, env file, generated types) and removes it safely on Windows, the archive gate reads the worktree, and long requirements are caught in ready

## Tasks

- [x] T1 One script sets up a worktree (dependencies, env file, generated types) and removes it safely on Windows (done 2026-12-20)
- [x] T2 The archive gate reads the verify report in the worktree and matches only the archive command (kit issues #1 and #4) (done 2026-12-20)
- [x] T3 /kit:ready runs openspec validate --strict so long requirements are split before the build (done 2026-12-20)

## Notes

Now: Done. smooth-worktrees archived 2026-12-20. Merge with M35 has two one-line overlaps (close summary line, verify diff path).
