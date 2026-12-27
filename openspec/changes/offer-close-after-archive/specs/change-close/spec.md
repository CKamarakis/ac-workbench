# Spec Delta

## ADDED Requirements

### Requirement: Archived but not closed
The kit SHALL treat the change archived last as not closed while any of these is left: its own files are uncommitted, or its own worktree (the one named after it) still exists, merged back or not. Work that only waits to be pushed, a branch with no worktree and older archived changes SHALL NOT count. This check SHALL change nothing.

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

#### Scenario: New change with an old name
- **GIVEN** `add-x` was archived and closed, and a new change is planned under the same name
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Unrelated edits
- **GIVEN** `add-x` is closed, and the user has an uncommitted roadmap edit and a worktree for another change
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Older archived change
- **GIVEN** `add-y` was archived last and is closed, and the older `add-x` still has a worktree
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported for `add-x`
