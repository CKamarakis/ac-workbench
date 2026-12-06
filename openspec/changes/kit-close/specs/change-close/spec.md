# Spec Delta

## Purpose

Finishes an archived change in one step: roadmap, docs page, report, one commit, then merge back, push and worktree removal after one question, ending with a short summary.

## ADDED Requirements

### Requirement: Close runs after an archive
`/kit:close` SHALL finish one archived change. When the change named, or the one archived last, is still active, it SHALL say so and stop without changing anything.

#### Scenario: Change not archived yet
- **GIVEN** `openspec/changes/add-x/` is still active
- **WHEN** the user runs `/kit:close add-x`
- **THEN** close says "add-x isn't archived yet: run /openspec-archive-change first" and changes nothing

#### Scenario: Close run again
- **GIVEN** `add-x` was closed before, and the user said no to the push then
- **WHEN** the user runs `/kit:close add-x` again
- **THEN** close says the roadmap, docs, report and commit are done, and offers only what's left: the push and the worktree removal

#### Scenario: Last archived change by default
- **GIVEN** `add-x` was archived last
- **WHEN** the user runs `/kit:close` with no name
- **THEN** close works on `add-x` and names it first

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
Close SHALL ask one question that names every outward step that applies (merge `<branch>` into `<base>`, push `<target>`, remove the worktree) and SHALL run them only on a yes. On a no it SHALL do none of them and say how to run them later.

#### Scenario: User says no
- **WHEN** the user answers no to "Merge wt/add-x into main, push main to origin, remove the worktree?"
- **THEN** nothing is merged, pushed or removed, and the summary lists the commands to do it later

### Requirement: Push target
Close SHALL push to the branch the user names in the request, else to `close.push_to` in `.claude/kit.json`, else to the current branch's upstream. It SHALL name the target in the question. Without a remote or an upstream it SHALL push nothing and say so.

#### Scenario: Target named in the prompt
- **GIVEN** `.claude/kit.json` has `"close": { "push_to": "main" }`
- **WHEN** the user says "close and push to dev"
- **THEN** the question names `dev`, and a yes pushes `dev`

#### Scenario: Push fails
- **GIVEN** the merge back succeeded and the remote rejects the push
- **WHEN** close pushes
- **THEN** it names the error, never forces or retries, keeps the worktree and its branch, and the summary gives the push and removal commands to run later

#### Scenario: No remote
- **GIVEN** the repo has no remote
- **WHEN** close runs
- **THEN** no push is offered, and the summary says "not pushed: no remote"

### Requirement: Checks before the commit
Close SHALL check that the change's verify result is `pass` or `overridden`, that the merge back can fast-forward, and which files are uncommitted. Files outside the change, roadmap, docs and report SHALL be named and left out of the commit. A failed check SHALL be named, and the outward steps it affects SHALL be skipped.

#### Scenario: Other uncommitted files
- **GIVEN** `src/app.ts` has uncommitted edits unrelated to `add-x`
- **WHEN** close commits
- **THEN** the commit leaves `src/app.ts` out, and the summary names it as still uncommitted

#### Scenario: Base branch moved on
- **GIVEN** `main` has a commit that `wt/add-x` doesn't have
- **WHEN** close checks the merge back
- **THEN** it says the merge can't fast-forward, offers no merge or worktree removal, and suggests merging `main` into `wt/add-x` first

### Requirement: Worktree removal never forced
Close SHALL remove the change's worktree and its `wt/<change>` branch only after the merge back and the push (when one was offered) succeeded, with `git worktree remove` and `git branch -d`. When git refuses, it SHALL name what is left and remove nothing.

#### Scenario: Untracked file in the worktree
- **GIVEN** the worktree holds an untracked file
- **WHEN** close removes the worktree
- **THEN** git refuses, close names the file, and the worktree and branch stay

### Requirement: Close summary
Close SHALL end with a short summary: the change, the commit, what was updated (roadmap, docs page with its path, report), what was merged, pushed and removed or why not, what is still uncommitted, and then offer `/kit:next`.

#### Scenario: Summary after a full close
- **WHEN** close finishes after a yes
- **THEN** the summary names the commit, the ticked roadmap task, `knowledge/docs/index.html`, the kept report, the merge, the push target and the removed worktree, and offers `/kit:next`
