---
title: Offer close after archive
sources:
  - notes/2026-12-27-offer-archive-and-close-when-work-is-done.md
---

# Offer close after archive

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Right after an archive the agent asks whether to close it now, and runs close itself on a yes
- /kit:next offers close before the roadmap when the last archived change isn't closed
- /kit:status shows one line when the last archived change isn't closed, and nothing otherwise
- Not closed means something is left to commit, merge back or remove (the worktree). A waiting push doesn't count
- Only the change archived last is checked
- No reminder when a session opens, and no reaction to 'it works live': too much
- Small enough to skip a PRD: goes straight to the change offer-close-after-archive

## Open questions


<!-- kit-explore-undo {"new":true} -->
