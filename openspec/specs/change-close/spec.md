# change-close Specification

## Purpose

Finishes a piece of work in one step: roadmap, docs page, report, one commit, then merge back, push and worktree removal after one question, ending with a short summary of what was done and what's left.

## Requirements

### Requirement: Close runs when the user asks
`/kit:close` SHALL finish one change: the one named, else the one archived last, else the only active change. It SHALL also run with no OpenSpec change at all (a small fix), and then work on the current branch: commit, merge back, push, worktree removal. It SHALL never refuse to run because a step of the flow was skipped.

#### Scenario: Last archived change by default
- **GIVEN** `add-x` was archived last
- **WHEN** the user runs `/kit:close` with no name
- **THEN** close works on `add-x` and names it first

#### Scenario: Small fix without a change
- **GIVEN** a project with no active or archived OpenSpec change, on branch `fix-typo` with one commit ahead of its upstream
- **WHEN** the user runs `/kit:close`
- **THEN** close says no OpenSpec change is involved, and offers the push of `fix-typo`

#### Scenario: Close run again
- **GIVEN** `add-x` was closed before, and the user said no to the push then
- **WHEN** the user runs `/kit:close add-x` again
- **THEN** close says the roadmap, docs, report and commit are done, and offers only what's left: the push and the worktree removal

### Requirement: Skipped flow steps asked once
When the change isn't archived, or its verify result isn't `pass` or `overridden`, close SHALL name those steps and ask once: do them first, or close anyway. "Do them first" SHALL hand off to that step (`/kit:verify`, `/openspec-archive-change`) and stop. "Close anyway" SHALL go on with every step, and the summary SHALL list the skipped steps under what's left. Close SHALL never run verify itself.

#### Scenario: Change not archived yet
- **GIVEN** `openspec/changes/add-x/` is still active and has no passing verify
- **WHEN** the user runs `/kit:close add-x`
- **THEN** close says add-x isn't verified or archived, and asks "verify and archive first, or close anyway?"

#### Scenario: Close anyway
- **GIVEN** the user answered "close anyway" for the unverified, active `add-x`
- **WHEN** close finishes
- **THEN** it committed, merged and pushed as asked, and the summary's "Left for you" names the verify and the archive of add-x

#### Scenario: Archived in a worktree, close run from the main checkout
- **GIVEN** `add-x` was archived in the worktree `.claude/worktrees/add-x`, and the main checkout still has the active `add-x`
- **WHEN** the user runs `/kit:close add-x` in the main checkout
- **THEN** close says add-x was archived in that worktree and works on the worktree: merge back, push, removal

### Requirement: Steps in a fixed order
Close SHALL run its steps in this order, skipping the ones that don't apply: roadmap, docs page, report, commit, then the one question, merge back, push, worktree removal, summary. Each step that writes SHALL go into one commit before anything leaves the machine.

#### Scenario: Everything applies
- **GIVEN** `add-x` was archived in the worktree `.claude/worktrees/add-x`, the project has a roadmap that links `add-x` and a docs page
- **WHEN** close runs and the user says yes to each offer
- **THEN** the roadmap task is ticked, the docs page rebuilt and the report kept, all in one commit, and only then are the merge, push and worktree removal offered

#### Scenario: Nothing to merge
- **GIVEN** `add-x` was archived on the current branch, with no worktree
- **WHEN** close runs
- **THEN** no merge or worktree step is offered, and the question names only the push

### Requirement: One question before anything leaves the machine
Close SHALL ask one question that names every outward step that applies (merge `<branch>` into `<base>`, push `<branch>` to `<remote>/<target>`, remove the worktree) and SHALL run them only on a yes. On a no it SHALL do none of them and say how to run them later.

#### Scenario: User says no
- **WHEN** the user answers no to "Merge wt/add-x into main, push main to origin/main, remove the worktree?"
- **THEN** nothing is merged, pushed or removed, and the summary lists the commands to do it later

### Requirement: Push target
Close SHALL push the branch the work ends up on (the base branch after a merge back, else the current branch). The remote branch it pushes to SHALL be the one the user names in the request, else `close.push_to` in `.claude/kit.json`, else the pushed branch's upstream. It SHALL name both in the question. Without a remote, or with no named target and no upstream, it SHALL push nothing and say so.

#### Scenario: Target named in the prompt
- **GIVEN** `.claude/kit.json` has `"close": { "push_to": "main" }`, and `add-x` is merged back into `main`
- **WHEN** the user says "close and push to dev"
- **THEN** the question says "push main to origin/dev", and a yes pushes `main` to `origin/dev`

#### Scenario: Push fails
- **GIVEN** the merge back succeeded and the remote rejects the push
- **WHEN** close pushes
- **THEN** it names the error, never forces or retries, keeps the worktree and its branch, and the summary gives the push and removal commands to run later

#### Scenario: No remote
- **GIVEN** the repo has no remote
- **WHEN** close runs
- **THEN** no push is offered, and the summary says "not pushed: no remote"

### Requirement: Checks before the commit
Close SHALL check that the merge back can fast-forward, and which files are uncommitted. The kit's own settings (`.claude/kit.json`, and the `.gitignore` lines the kit wrote) count as the close's own. Other files outside the change, roadmap, docs and report SHALL be named and left out of the commit. When the merge back can't fast-forward, close SHALL offer no merge, push or worktree removal, since the work isn't on the pushed branch yet.

#### Scenario: Other uncommitted files
- **GIVEN** `src/app.ts` has uncommitted edits unrelated to `add-x`
- **WHEN** close commits
- **THEN** the commit leaves `src/app.ts` out, and the summary names it as still uncommitted

#### Scenario: Base branch moved on
- **GIVEN** `main` has a commit that `wt/add-x` doesn't have
- **WHEN** close checks the merge back
- **THEN** it says the merge can't fast-forward, offers no merge, push or worktree removal, and suggests merging `main` into `wt/add-x` first

### Requirement: Worktree removal never forced
Close SHALL remove the change's worktree and its `wt/<change>` branch only after the merge back and the push (when one was offered) succeeded, with the kit's worktree script from the main checkout, which never forces. When the script refuses, close SHALL name what it says and remove nothing more. When the worktree stays, the close summary SHALL say to remove it later with `/kit:worktree`.

#### Scenario: Untracked file in the worktree
- **GIVEN** the worktree holds an untracked file
- **WHEN** close removes the worktree
- **THEN** the script refuses, close names the file, and the worktree and branch stay

#### Scenario: Worktree left for later
- **GIVEN** the user said no to the one question
- **WHEN** close shows its summary
- **THEN** the worktree line says to remove it with `/kit:worktree`, not with plain `git worktree remove`

### Requirement: Close summary
Close SHALL end with a short summary: the change, the commit, what was updated (roadmap, docs page with its path, report), what was merged, pushed and removed or why not, what is still uncommitted, and "Left for you": the flow steps the user skipped and the change's open decisions, named once. Then it SHALL offer `/kit:next`.

#### Scenario: Summary after a full close
- **WHEN** close finishes after a yes
- **THEN** the summary names the commit, the ticked roadmap task, `knowledge/docs/index.html`, the kept report, the merge, the push target and the removed worktree, and offers `/kit:next`

#### Scenario: Open decisions left
- **GIVEN** `add-x` has one decision left for "Later"
- **WHEN** close finishes
- **THEN** the summary's "Left for you" names that decision once, without asking about it

### Requirement: CI result after the push
After close pushes to a GitHub remote, it SHALL read the CI runs for the pushed commit with `gh` and say whether CI passed, failed or is still running, with a link to each run. A failed run SHALL come first in the summary. While runs are still going, close SHALL offer once to wait for them and report the result. Close SHALL NOT re-run CI or change anything.

#### Scenario: CI failed
- **GIVEN** close pushed commit `abc1234`, and its CI run failed
- **WHEN** close shows the summary
- **THEN** the first line says CI failed on `abc1234`, with the run's name and link

#### Scenario: CI still running
- **GIVEN** the CI run for the pushed commit is still going
- **WHEN** close shows the summary
- **THEN** it says CI is running, with the link, and offers to wait and report the result

#### Scenario: CI can't be read
- **GIVEN** `gh` isn't installed, the remote isn't on GitHub, or the project has no CI runs for the commit
- **WHEN** close finishes a push
- **THEN** the summary says in one line that CI wasn't checked, and why

#### Scenario: Nothing pushed
- **WHEN** the user said no to the one question
- **THEN** close doesn't read CI
