# Design

## Context

Planning happens in three places: `/openspec-explore` and `/openspec-propose` (OpenSpec's own skills, which the kit can't edit) and `/kit:prd`. The kit reaches the OpenSpec skills through its routing block in `CLAUDE.md`, as it already does for the explore record and the visual check.

## Goals / Non-Goals

**Goals:** a quick look at a layout while it is still words. **Non-Goals:** keeping mockups, a design tool, pixel-perfect pages, a new command.

## Decisions

- **D1 A rule in the routing block, plus one line in `/kit:prd`.** The routing block is the only way to reach explore and propose. The PRD skill gets a pointer where screens are described.
- **D2 Written to `$(git rev-parse --git-dir)/kit-mockup.html`.** Inside `.git` it is never committed and leaves nothing in the working tree, the same place verify uses for its review diff. One file, overwritten each time, so nothing piles up. Outside a git repository, the session's scratch folder.
- **D2b In a worktree** the git folder is `.git/worktrees/<name>`, so the rule names `git rev-parse --git-dir`, not the literal `.git` (verify).
- **D3 Offered, never automatic.** Claude offers it once when a layout is hard to picture (several elements whose placement matters, or the user can't tell which of two layouts is meant), and makes it on a yes or when the user asks. Plain HTML and CSS, no libraries, rough on purpose.
- **D4 The decision is written down.** What the user picked from the mockup goes into the explore record, the PRD's UX notes or the design, in words.

## Risks / Trade-offs

- Tokens: a rough page is a few hundred lines at most. Offered only when it helps, so it stays rare.
- A mockup can look more final than it is: it says "rough mockup" at the top.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-18. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | The routing block in lanes.mjs is copied into every project's CLAUDE.md on re-sync. |
| Undo | low | Reverting the commits undoes it; projects get it only on re-sync. |
| Safety | low | Guidance only: no secrets, permissions or user data. The mockup stays inside .git. |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec

<!-- kit-safeguards-data {"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"The routing block in lanes.mjs is copied into every project's CLAUDE.md on re-sync."},"undo":{"level":"low","why":"Reverting the commits undoes it; projects get it only on re-sync."},"safety":{"level":"low","why":"Guidance only: no secrets, permissions or user data. The mockup stays inside .git."}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]} -->
