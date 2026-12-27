# Spec Delta

## ADDED Requirements

### Requirement: Unclosed change in status
When the change archived last isn't closed yet, `/kit:status` SHALL show one line that names it, what's left, and `/kit:close`. When it is closed, status SHALL show nothing about it.

#### Scenario: Forgotten close
- **GIVEN** `add-x` was archived last and its worktree is still there
- **WHEN** the user runs `/kit:status`
- **THEN** one line says `add-x` is archived but not closed, names the worktree as what's left, and gives `/kit:close add-x`

#### Scenario: Archived in its worktree
- **GIVEN** `add-x` was archived in its own worktree, and the main checkout still has it active
- **WHEN** the user runs `/kit:status` from the main checkout
- **THEN** the line says `add-x` isn't closed yet, and `add-x` isn't listed as work under way

#### Scenario: Everything closed
- **GIVEN** the change archived last is closed
- **WHEN** the user runs `/kit:status`
- **THEN** the report has no line about closing
