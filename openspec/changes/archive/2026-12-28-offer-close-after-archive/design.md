# Design

## Context

See proposal.md for the motivation. What exists today:

- `archive-gate.mjs` runs before a command (PreToolUse). Its close message says "after the archive, if OpenSpec didn't already offer it, suggest /kit:close". It is sent with the archive skill's first step and again with the final move, before either has run.
- The hook reads change names from the command text. A move written with variables, such as `mv "$ROOT" "$DIR/archive/2026-12-27-add-x"`, gives no name and so no message (checked 2026-12-27).
- OpenSpec's own after-archive action exists only in projects whose `openspec/config.yaml` has it. This repo doesn't.
- `next.mjs` has no rule for a change that is archived but not closed. `close.mjs facts` already works out what is left.

Checked in the Claude Code hooks reference (https://code.claude.com/docs/en/hooks, 2026-12-27): PostToolUse runs after a tool succeeds, receives `tool_name`, `tool_input`, `tool_response` and `cwd`, and can return `additionalContext`, which is added "alongside the tool result". **Unverified:** that it behaves this way on Windows for both Bash and PowerShell. Task 1.1 checks it before anything is built on it.

## Goals / Non-Goals

**Goals:**
- One clear question at the moment the archive is done, in every kit project.
- The same definition of "not closed" in next and status.

**Non-Goals:**
- Any change to what `/kit:close` does or to its one question before a merge or push.
- Blocking anything.
- A new session-start reminder.

## Decisions

**D1. A hook compares the folders before and after the command.** Before a command that mentions "archive", it notes which changes are active. Afterwards, a change that went from active to archived is the one just archived, and only then the message is sent. It runs on PreToolUse, PostToolUse and PostToolUseFailure, so an archive that worked inside a command that later failed counts too. The close part leaves `archive-gate.mjs`. Its reminders about open decisions and the user's OK stay, since they matter before the archive.
- Alternative: only reword today's message. Rejected, because it would still be sent before the archive and miss moves written with variables.
- Alternative: a Stop hook that holds the agent until it asks. Rejected as too heavy for a suggestion.

**D2. The command's text decides nothing about the change.** The first build read the change name from the text of the command. The group 1 review found seven ways that goes wrong (line breaks, `cd`, notes that quote a command, renames, older archives with the same name). Comparing folders has none of them. The text is used only to skip commands that don't mention an archive, and git commands that bring in an archive made elsewhere, such as a pull. A merge back is seen in the folders: another worktree already had that archive before the command.
- The note waits in the system temp folder under the tool call's ID while the command runs, and is removed after it. One left by a command that never ran is removed after a day.

**D3. The message asks for one question, then action.** It tells the agent to end its reply by asking whether to close the change now, and to run `/kit:close <change>` itself on a yes. When OpenSpec's after-archive action asks the same thing, that is the one question. When the user already asked to close, the agent runs it without asking.

**D4. One function decides "not closed".** `close.mjs` gets a read-only function used by next and status. It takes the change archived last, as close does, and returns the steps left:

| Step | Counts when |
|---|---|
| commit | files of the change's own folder (active or archived path) are uncommitted |
| merge | the branch of its own worktree isn't merged back, also when it can't fast-forward |
| worktree | its own worktree is still there |

- It is narrower than `facts().left` on purpose. That list counts any uncommitted roadmap, docs or spec file, so an ordinary roadmap edit would look like an unclosed change. It also falls back to the worktree the session is in, which may belong to other work.
- It reports only what close can finish, and close finds the change with the same lookup. "Its own" worktree is the one named after the change (`wt/<change>` or `.claude/worktrees/<change>`). A worktree with another name never counts: a new worktree made from GitHub while the local `main` is behind also holds old archives, and close must not offer to remove it. A branch with no worktree doesn't count either, since close has no step for it. (Verify, 2026-12-27, user.)
- "Archived last" is seen from where the session is. The main folder also looks in each change's own worktree. A session in a worktree sees only the archives in that worktree.
- An older change counts only when it is archived in its own worktree and the main checkout still has it active. Without this, next would say to verify and archive it again. (Verify round 2, 2026-12-27, user.)
- A worktree with no branch checked out counts only while it holds the archive. Close then says it has no branch to merge.
- Close with no name takes what next would offer, by the same rule. When everything is closed, it takes the change archived last.
- Commands name the dated folder when the plain name isn't clear, such as a name used before. Folder names that aren't kebab-case are ignored, because the name ends up in a command.
- On the same date, an uncommitted archive counts as the last one, then the most recent commit.
- Push alone is left out (user decision). A branch that isn't merged back counts, pushed or not (D8).
- No git, or a git error, gives nothing left.

**D5. Next puts close after the work under way and before everything else.**

```
merge conflict in a generated page
  -> several tracks or changes: choose
    -> active change's own step      (close shown as a reminder line)
      -> archived but not closed     <- new
        -> PRD question -> explores -> roadmap
```

The reason also names what comes after, so the user still sees where the roadmap goes. On a milestone track, a change linked to another milestone is not offered, and changes under way on other tracks don't hold the close step back: they belong to other sessions. When the user names an explore (`--explore`), that explore is the step and close is the line. When the user names the unclosed change itself (`--change`), close is the step, also after a no: they asked about it. The PRD of a change that waits in its own worktree comes up once that change is closed. The leftover-worktree line is left out when the close step or line already covers that worktree.

**D6. Status shows a line, not a new section.** It sits with "Doesn't match", which is only shown when there is something to show.

**D7. A no is remembered, silence isn't.** (Decision D1, user, 2026-12-27.) Close stays the first suggestion in next until the user answers. On a no, given after the archive or in next, the agent records it with one `close.mjs` command, and next then shows only a one-line reminder and asks nothing. The answer is kept per archived change in the git folder, shared by all worktrees and never committed, like the leftover-worktree reminders. Status never asks, so its line stays while something is left.
- An archive the user ran in their own terminal sends no hook message. Next then says the change was archived and offers close.

**D8. An open pull request still counts as not closed.** (Decision D2, user, 2026-12-27.) It counts while the change's worktree is there (narrowed at verify, 2026-12-27, user). No check for a pushed branch is made. A user who is waiting for a merge says no once, and D7 keeps it quiet. Close itself doesn't change: it offers its own local merge back.

**D9. Finding the change archived last stays cheap.** `lastArchived` runs git once per archived change today. Next and status would pay for that on every run, so git is asked only about the folders that share the newest date. The docs page check had the same cost, one git call per archived change, and now makes one call for all of them. `/kit:next` in this repo went from about 13 s to about 2.5 s (59 archived changes).

## Risks / Trade-offs

- [The archive and everything else was committed by hand, but the roadmap wasn't updated] → Not seen as unclosed. The after-archive question is the main guard, and `roadmap.mjs check` already says "Now may be stale".
- [An archive run as a background command] → The hook may look before it has finished, so no question comes. Next and status catch it.
- [A pull request branch with no worktree, or work in a worktree with another name] → Not seen as unclosed once it's committed. The question right after the archive still comes. Accepted by the user at verify.
- [A command that mixes an archive hidden in a variable with a git merge or checkout, or a pull with text about an archive] → The question can be missed, or come once too often. Next catches a missed one.
- [Two sessions archive at the same moment] → A change outside this session's folder counts only when the command names it or its worktree.
- [The agent ignores the message] → Next and status catch it. An eval checks the wording.
- [Both OpenSpec and the hook ask] → D3 names them as the same question. An eval covers it.
- [More git calls in next and status] → Only for the change archived last. Measure next before and after in task 2.3.

- [A pull request merged by squash never shows the branch as merged] → The change counts as not closed until its worktree and branch are gone. One no keeps it quiet.
- [The agent forgets to record a no] → Next offers close once more, and records the answer then. An eval covers it.

## Migration Plan

Ships as a normal kit update. Projects get the hook, next and status with it. The routing block changes on the next `/kit:start` re-sync. To roll back, go back to the earlier kit version. No files change format.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-27. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | changes what a hook does in every kit project, next's output and four specs |
| Undo | low | reverting the commits undoes it, and the remembered no is a small local file |
| Safety | high | edits archive-gate.mjs, the hook that blocks unverified archives |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, spec review after each task group
- **Group review because:** reach rated high; safety rated high

<!-- kit-safeguards-data {"date":"2026-12-27","ratings":{"reach":{"level":"high","why":"changes what a hook does in every kit project, next's output and four specs"},"undo":{"level":"low","why":"reverting the commits undoes it, and the remembered no is a small local file"},"safety":{"level":"high","why":"edits archive-gate.mjs, the hook that blocks unverified archives"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","group-review"],"groupWhy":"reach rated high; safety rated high"} -->
