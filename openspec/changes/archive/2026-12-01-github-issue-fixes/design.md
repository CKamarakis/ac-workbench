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
  - Kit project = that folder has `.claude/kit.json`, or it lies inside `CLAUDE_PROJECT_DIR` and that folder has one. This covers a worktree under `.claude/worktrees/` where the stamp isn't committed. The "inside" condition keeps an unrelated folder from borrowing the started-in folder's stamp. A worktree made outside the project folder needs its own stamp.
  - A command that points at another folder (a move's full path, a `cd` before `openspec`) is checked in the project at or above that folder, as openspec finds it (added at verify, S2). Alternative: block when either the worktree's or the main folder's copy is unverified. Rejected: the main folder always holds the committed plan without a report, so every worktree archive would be blocked again.
  - Alternative: `git rev-parse --show-toplevel`. Rejected: a git call per hook adds time, and the walk-up needs no git.
  - Alternative: drop `CLAUDE_PROJECT_DIR`. Rejected: the session-start hook may run before any cwd is known.
- **D2 Quote-aware segments.**
  - One small splitter walks the text, tracks `'`/`"` state, and splits at `;`, `&&`, `||`, `|`, `&` and new lines outside quotes only. The escape character is `\` in Bash and the backtick in PowerShell (the tool name says which).
  - An `openspec` run counts anywhere in a segment: after a prefix, inside a wrapper shell's string or a subshell. Only a printing command (`echo`, `printf`, `Write-Output`, `git`, `gh`) has its text ignored, except its `$(...)` subshells; an unclosed quote's text is still read.
  - Changed at verify: the first version counted `openspec` only as a segment's first word, and the security review showed that let `npx -y openspec archive`, `bash -c "…"` and similar through, which the old regex blocked. Ignoring only printing commands' text keeps the commit-message fix and errs toward gating.
  - Every plain word after `archive` is a candidate name (the gate keeps the ones that exist), so a flag's value never hides the name.
  - Move detection uses the same splitter.
  - Alternative: blank out all quoted text first. Rejected: it breaks the quoted CLI path form `"…/openspec" archive`, which a test already covers.
- **D3 Test titles.**
  - Extract the first string argument of `test(`, `it(`, `describe(`, and their `.only`/`.skip`/`.each(table)(…)` forms, in `'`, `"` or `` ` `` quotes, with escapes like `\'` read as the character. Tests in `//` or `/* */` comments don't count as titles (they can still give `maybe`).
  - Match the scenario name as whole words, ignoring case, with the `namedIn`-style boundaries already used for package names.
  - Status `maybe` when the name appears only elsewhere in the file. Among `named` hits, prefer one in `changedFiles()`.
  - `maybe` keeps an ADVISORY item, worded "scenario test unclear (name only outside test titles)". The summary line counts it with the tested ones and shows how many are maybe: "N with a test (J maybe)" (user's choice, D2 in decisions.md).
- **D4 Guidance wording.** Extend the existing worktree sentence in `lanes.mjs` and regenerate the golden fixture. Word it as observed behaviour and cite the Claude Code worktrees doc. No new skill text.

## Risks / Trade-offs

- [The hook event's `cwd` might not follow `EnterWorktree`] → Checked 2026-11-28 (task 1.1) with a temporary logging hook in this repo: after `EnterWorktree`, Bash and PowerShell events both had `cwd` = the worktree, while `CLAUDE_PROJECT_DIR` stayed on the main checkout. That confirms the cause of issue #4 and that D1 works; no fallback needed.
- [Fewer `named` scenarios after D3] → This is the point. A scenario that used to look covered now shows as `maybe` or missing, and the agent records a real test for it (verify step 5).
- [Titles built at run time, e.g. template literals with `${}`, aren't read] → They show as `maybe` or missing, and the agent records them by hand.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-11-29. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | changes a blocking hook's behaviour (archive gate) and the verify report's output, which other kit steps read |
| Undo | low | reverting the commits undoes it fully; nothing written outside the repo |
| Safety | high | touches the blocking archive gate hook |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge

<!-- kit-safeguards-data {"date":"2026-11-29","ratings":{"reach":{"level":"high","why":"changes a blocking hook's behaviour (archive gate) and the verify report's output, which other kit steps read"},"undo":{"level":"low","why":"reverting the commits undoes it fully; nothing written outside the repo"},"safety":{"level":"high","why":"touches the blocking archive gate hook"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"]} -->
