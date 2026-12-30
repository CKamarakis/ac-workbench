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
Close SHALL ask one question that names every step that applies (merge `<branch>` into `<base>`, push `<branch>` to `<remote>/<target>`, remove the worktree, mark the PRD as Shipped, mark the milestone as done) and SHALL run only what the yes covers. The user SHALL be able to leave out the PRD or the milestone. On a no it SHALL do none of them and say how to run them later. It SHALL NOT include a release.

#### Scenario: User says no
- **WHEN** the user answers no to "Merge wt/add-x into main, push main to origin/main, remove the worktree?"
- **THEN** nothing is merged, pushed or removed, and the summary lists the commands to do it later

#### Scenario: PRD and milestone finished
- **GIVEN** `add-x` is archived in its worktree, its PRD is Building with no other active change, and its milestone has no open task
- **WHEN** close asks its question
- **THEN** the one question names the merge, the push, the worktree, the PRD as Shipped and the milestone as done

#### Scenario: One left out
- **GIVEN** the question names the PRD and the milestone
- **WHEN** the user leaves out the PRD
- **THEN** the milestone is marked done, the PRD stays Building, the summary says so, and a later close doesn't ask about it again

#### Scenario: Not finished yet
- **GIVEN** the milestone has an open task, and another active change, here or in another worktree, is planned from the same PRD
- **WHEN** close asks its question
- **THEN** it names neither

#### Scenario: No PRD and no roadmap
- **GIVEN** a project without PRDs or a roadmap
- **WHEN** close asks its question
- **THEN** it names only the merge, the push and the worktree removal that apply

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

### Requirement: Archived but not closed
The kit SHALL treat the change archived last as not closed while any of these is left: its own files are uncommitted, or its own worktree (the one named after it) still exists, merged back or not. Work that only waits to be pushed, a branch with no worktree, a merged worktree with no branch and older archived changes SHALL NOT count. An older change SHALL still count when it is archived in its own worktree and the main checkout has it active. This check SHALL change nothing.

#### Scenario: Archived and uncommitted
- **GIVEN** `add-x` was archived last and its archived folder isn't committed
- **WHEN** the kit checks for unclosed work
- **THEN** `add-x` is not closed, with "commit" left

#### Scenario: Worktree not merged back
- **GIVEN** `add-x` was archived and committed in `.claude/worktrees/add-x`, and the main checkout still has it active
- **WHEN** the kit checks from the main checkout
- **THEN** `add-x` is not closed, with the merge and the worktree left

#### Scenario: Only the push is left
- **GIVEN** `add-x` is archived and committed on `main`, has no worktree, and `main` is 3 commits ahead of its upstream
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Waiting on a pull request
- **GIVEN** `add-x` was archived last, and its branch is pushed from its worktree but not merged into `main` yet
- **WHEN** the kit checks for unclosed work
- **THEN** `add-x` is not closed, with the merge and the worktree left

#### Scenario: Only its branch is left
- **GIVEN** `add-x` is archived and committed on `main`, and its branch `wt/add-x` is still there with no worktree
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported, since close has nothing to finish

#### Scenario: Archive in a worktree of another name
- **GIVEN** the session is in a new worktree `calm-fox` that has `add-x` archived, and the main checkout doesn't have that archive yet
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported, so `calm-fox` is never offered for a merge or removal

#### Scenario: Worktree with no branch
- **GIVEN** the archive of `add-x` is in `main`, and its worktree has no branch checked out
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported, since close has nothing to finish

#### Scenario: Older change still active in main
- **GIVEN** `add-a` was archived in its own worktree and `main` still has it active, and `add-b` was archived later and closed
- **WHEN** the kit checks from the main checkout
- **THEN** `add-a` is not closed, with the merge and the worktree left

#### Scenario: New change with an old name
- **GIVEN** `add-x` was archived and closed, and a new change is planned under the same name
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Unrelated edits
- **GIVEN** `add-x` is closed, and the user has an uncommitted roadmap edit and a worktree for another change
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Older archived change
- **GIVEN** `add-y` was archived last and is closed, and the older `add-x` is archived in `main` and still has a worktree
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported for `add-x`

### Requirement: Earlier OK counts at close
When the user's OK before merge named steps, close SHALL run those steps without asking again, and SHALL ask only about steps the OK didn't name. The OK SHALL count only on the computer it was given on, while verify passed and the branch to merge or push holds exactly the approved code, committed. The user SHALL be able to take it back. When the merge applies and the OK didn't name it, close SHALL ask about everything.

#### Scenario: OK covers everything
- **GIVEN** the user's OK named the archive, merge, push and worktree removal, and the code is the same
- **WHEN** close runs after the archive
- **THEN** it asks nothing and runs the named steps

#### Scenario: Code changed since the OK
- **GIVEN** a source file changed after the OK
- **WHEN** close runs
- **THEN** it asks its full question

#### Scenario: Push the OK did not name
- **GIVEN** the OK named the merge and the worktree removal, and a remote was added later
- **WHEN** close runs
- **THEN** it asks only about the push

#### Scenario: Approved code not committed
- **GIVEN** the user's OK covered code that isn't committed on the branch yet
- **WHEN** close runs
- **THEN** it asks its full question

#### Scenario: New code on the branch after a first merge
- **GIVEN** close merged the change but couldn't remove its worktree, and new code was committed on its branch
- **WHEN** close runs again from the main checkout
- **THEN** it asks its full question

#### Scenario: OK taken back
- **GIVEN** the user's OK named the steps, and then the user takes it back
- **WHEN** close runs
- **THEN** it asks its full question

### Requirement: Marks that can be trusted
Close SHALL offer a milestone only when its ID is used once. It SHALL print titles with only letters, digits and plain punctuation, and SHALL NOT offer a PRD or milestone whose path has a character a shell acts on. A PRD that an earlier close marked but didn't commit SHALL count as this close's own file.

#### Scenario: Two milestones with one ID
- **GIVEN** a merge left two milestones with the ID `M5`
- **WHEN** close asks its question
- **THEN** it names neither

#### Scenario: Close stopped after marking
- **GIVEN** a close marked the PRD as Shipped and stopped before its commit
- **WHEN** close runs again
- **THEN** the PRD is in its commit

### Requirement: Waiting changes named after the merge
Once the change is archived in the main checkout, the close summary SHALL name the open changes whose proposals wait for it, with their folders and what each one still waits for.

#### Scenario: One change was waiting
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** close has merged `add-a`
- **THEN** the summary names `add-b` and its folder

#### Scenario: Not merged
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** the user says no to the merge
- **THEN** the summary doesn't say that `add-b` can go on

#### Scenario: Waits for two
- **GIVEN** `add-b` waits for `add-a` and `add-c`, and `add-c` isn't merged
- **WHEN** close has merged `add-a`
- **THEN** the summary says `add-b` still waits for `add-c`
