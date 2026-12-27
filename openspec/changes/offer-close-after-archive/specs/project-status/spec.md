# Spec Delta

## ADDED Requirements

### Requirement: Unclosed change in status
When the change archived last isn't closed yet, `/kit:status` SHALL show one line that names it, what's left, and `/kit:close`. When it is closed, status SHALL show nothing about it.

#### Scenario: Forgotten close
- **GIVEN** `add-x` was archived last and its worktree is still there
- **WHEN** the user runs `/kit:status`
- **THEN** one line says `add-x` is archived but not closed, names the worktree as what's left, and gives `/kit:close add-x`

#### Scenario: Everything closed
- **GIVEN** the change archived last is closed
- **WHEN** the user runs `/kit:status`
- **THEN** the report has no line about closing
