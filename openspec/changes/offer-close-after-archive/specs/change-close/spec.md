# Spec Delta

## ADDED Requirements

### Requirement: Archived but not closed
The kit SHALL treat the change archived last as not closed while any of these is left: its own files are uncommitted, its own branch isn't merged back, or its own worktree still exists. Work that only waits to be pushed SHALL NOT count, and older archived changes SHALL NOT be checked. This check SHALL change nothing.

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
- **GIVEN** `add-x` was archived last, and its branch is pushed but not merged into `main` yet
- **WHEN** the kit checks for unclosed work
- **THEN** `add-x` is not closed, with the merge left

#### Scenario: Unrelated edits
- **GIVEN** `add-x` is closed, and the user has an uncommitted roadmap edit and a worktree for another change
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported

#### Scenario: Older archived change
- **GIVEN** `add-y` was archived last and is closed, and the older `add-x` still has a worktree
- **WHEN** the kit checks for unclosed work
- **THEN** nothing is reported for `add-x`
