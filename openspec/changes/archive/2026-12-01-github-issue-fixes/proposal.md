# Proposal

## Why

Three kit problems were reported from real use on Acme (GitHub issues #2, #3, #4), and all three were reproduced on 2026-11-28 in a throwaway folder:

- In a worktree, the archive gate reads the main checkout. It refuses an archive whose worktree verify had passed (#4).
- The gate also refuses a harmless command when `openspec archive <name>` appears only inside quoted text, such as a commit message (#4).
- The scenario-to-test check counts a scenario as tested when its title appears anywhere in a test file, even in a comment. A scenario called "Escape" counted as covered by a colour-contrast test (#2).
- Builds in a worktree keep hitting Claude Code's isolation refusals, and the kit doesn't warn about them up front (#3).

The first one blocks archiving from a worktree, which the kit's own Safeguards recommend.

## What Changes

- **Archive gate, project folder:** the kit's hooks read the project the session is working in. That is the nearest folder at or above the session's current folder that holds `.claude/kit.json` or `openspec/`, so a worktree is read as itself. With none, the hooks fall back to `CLAUDE_PROJECT_DIR` as today.
- **Archive gate, quoted text:** `openspec archive` and `openspec instructions archive` count only as the command itself, at the start of a command segment. Words inside a quoted argument, such as a commit message, `echo` or `-m "…"`, never count. Segments are split outside quotes only.
- **Scenario-to-test check:** a scenario counts as `named` only when a test title (the text of a `test`, `it` or `describe` call) contains the scenario name as whole words. A name found elsewhere in a test file becomes `maybe` and stays advisory, with the file shown. When several test files match, a file the change touched is preferred.
- **Worktree build guidance:** the routing block's worktree rule also says to use one simple command per call, to write multi-step scripts as files in the scratchpad, and not to use heredocs or chained commands.

```
session cwd ──► nearest folder with .claude/kit.json or openspec/ ──► project folder
                    │ none found
                    ▼
              CLAUDE_PROJECT_DIR (as today)
```

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-gates`:
  - "Archive gate" gains the worktree folder rule and the quoted-text rule.
  - "Scenario-to-test check" counts only test titles, and gains the `maybe` status.
- `skill-routing`: "Safeguards rule in the routing block" gains the command-shape guidance for worktree builds.

## Impact

- Code:
  - `plugins/kit/hooks/kit-project.mjs` (project folder)
  - `plugins/kit/hooks/archive-gate.mjs` (quote-aware segments)
  - `plugins/kit/scripts/verify.mjs` (scenario matching, `maybe` in the report and CLI)
  - `plugins/kit/scripts/lanes.mjs` (routing block)
- Tests:
  - `tests/kit/hooks.test.mjs`
  - `tests/kit/verify.test.mjs`
  - `tests/kit/lanes.test.mjs`
  - `tests/kit/fixtures/routing-block.golden.md`
- Docs: `plugins/kit/skills/verify/SKILL.md` step 5 (`maybe`), CHANGELOG, and a plugin version bump.
- The explore reminder and tool review reminder use the same project-folder helper, so they also read the worktree when the session is in one.
- **Unverified:** that the hook event's `cwd` follows `EnterWorktree`. One user bug report says the Bash cwd pin may not follow. Task 1.1 checks it in a real session before the rest of the fix relies on it.
- **Unverified:** that heredocs and chains are what the isolation refuses. Claude Code's docs ([worktrees](https://code.claude.com/docs/en/worktrees.md), "How Claude Code enforces isolation") only say it refuses commands it can't verify. The guidance is worded as what we saw.
- Out of scope: the 2026-10-31 note that capture in a worktree saves the note in the main folder. It may be the same root cause, so the note is linked here for later.
