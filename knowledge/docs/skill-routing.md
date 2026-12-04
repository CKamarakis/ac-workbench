---
title: Knowing which step and skill come next
---

## In short
The kit decides which tool handles each step of the work, writes those rules into the project's `CLAUDE.md`, and `/kit:next` tells you the next step and the skill to run for it.

## You use it when
- You ask "what's next?" or aren't sure which skill to use.
- You want several steps run in a row, like "verify then archive".
- Two installed tools could both do the same job and you want to know which one the kit uses.

## Key points
- Each step has exactly one owner. When two tools tie, the kit shows a conflict instead of guessing.
- `/kit:next` looks at the active change, your PRDs, explore records and the roadmap, in that order. With nothing under way it points to `/kit:status`.
- Reminders (open decisions, PRD questions, a stale docs page, a leftover worktree, old OpenSpec skills) are extra lines. They never replace the next step or block anything.
- Several named steps run one at a time. A step that asks you something or finds a blocking problem stops the chain there.

## How it works, roughly
The lane map gives each workflow phase exactly one owning tool, worked out from the registry. The same map produces the routing block in each project's `CLAUDE.md`. `/kit:next` reads the project's OpenSpec state, PRDs, explore records and roadmap, and names the next step with its owner.

## Why

- **Lane map derived from registry**: overlapping tools (OpenSpec and the kit both offer a verify step, for example) don't compete, and adding a tool changes the map through data, not code.
- **Kit owns next and status beside the OpenSpec router**: OpenSpec 2.2 added an `/openspec` router that also answers "what's next". Its answer skips the kit's own steps (`/kit:ready`, `/kit:verify`, docs, roadmap), and the router can't be turned off, so the routing block sends those questions to the kit.
- **Safeguards rule in the routing block**: when a build uses a worktree, it branches from the branch you're on. Claude Code's own worktree option branches from `main` instead, which would leave out the work in progress.
- **Explore rule in the routing block**: saving the explore record goes through a small skill, `/kit:explore-record`, because the routing block in `CLAUDE.md` can't run a kit script by itself.
- **Worktree clean-up after the merge back**: the offer comes right after the merge back, the moment the worktree holds nothing the branch doesn't. The removal never forces, so a note left in the worktree is never lost.
