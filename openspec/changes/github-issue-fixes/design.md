# Design

## Context

See proposal.md (Why). Current code:

- `kit-project.mjs` `projectDir()` returns `CLAUDE_PROJECT_DIR` first. Claude Code sets that to the folder it was started in, so in a worktree the hooks read the main checkout.
- `archive-gate.mjs` runs `ARCHIVE` and `INSTRUCTIONS` over the whole command text, so quoted text matches. Its move detection already reads per segment, but splits at `;`/`&&`/`|` even inside quotes.
- `verify.mjs` `scenarioCheck()` checks whether the scenario title appears anywhere in a test file's lowercased text.

## Goals / Non-Goals

**Goals:**
- The gate reads the worktree's own change folder.
- Quoted text never triggers the gate.
- Scenario matches are only test titles.

**Non-Goals:**
- A full shell parser.
- Following a `cd` into another worktree before `openspec archive`. The move detection keeps its existing `cd` handling.
- Capture writing to the main folder from a worktree (a separate note).
- Matching paraphrased scenario names. The agent still records those by hand.

## Decisions

- **D1 Project folder = nearest marker above cwd.**
  - The hooks walk up from `event.cwd` to the first folder holding `.claude/kit.json` or `openspec/`.
  - None found: `CLAUDE_PROJECT_DIR || cwd`, as today.
  - Kit project = that folder or `CLAUDE_PROJECT_DIR` has `.claude/kit.json`. This covers a worktree where the stamp isn't committed.
  - Alternative: `git rev-parse --show-toplevel`. Rejected: a git call per hook adds time, and the walk-up needs no git.
  - Alternative: drop `CLAUDE_PROJECT_DIR`. Rejected: the session-start hook may run before any cwd is known.
- **D2 Quote-aware segments.**
  - One small splitter walks the text, tracks `'`/`"` state, and splits at `;`, `&&`, `||`, `|` and new lines outside quotes only.
  - The archive patterns run against a segment's own words. The first word, with its quotes removed, must end in `openspec` or `openspec.cmd`, optionally after `&`, `npx` or `VAR=value`.
  - Move detection uses the same splitter.
  - Alternative: blank out all quoted text first. Rejected: it breaks the quoted CLI path form `"…/openspec" archive`, which a test already covers.
- **D3 Test titles.**
  - Extract the first string argument of `test(`, `it(`, `describe(`, and their `.only`/`.skip`/`.each` forms, in `'`, `"` or `` ` `` quotes.
  - Match the scenario name as whole words, ignoring case, with the `namedIn`-style boundaries already used for package names.
  - Status `maybe` when the name appears only elsewhere in the file. Among `named` hits, prefer one in `changedFiles()`.
  - `maybe` keeps the ADVISORY item, worded "scenario test unclear (name only outside test titles)", so it isn't counted as tested.
- **D4 Guidance wording.** Extend the existing worktree sentence in `lanes.mjs` and regenerate the golden fixture. Word it as observed behaviour and cite the Claude Code worktrees doc. No new skill text.

## Risks / Trade-offs

- [The hook event's `cwd` may not follow `EnterWorktree`; one user bug report says the Bash pin doesn't follow] → Task 1.1 checks this in a real session first. If `cwd` stays on the main checkout, fall back to reading the worktree from `git worktree list` for the change folder, and say so in the verify report.
- [Fewer `named` scenarios after D3] → This is the point. A scenario that used to look covered now shows as `maybe` or missing, and the agent records a real test for it (verify step 5).
- [Titles built at run time, e.g. template literals with `${}`, aren't read] → They show as `maybe` or missing, and the agent records them by hand.
