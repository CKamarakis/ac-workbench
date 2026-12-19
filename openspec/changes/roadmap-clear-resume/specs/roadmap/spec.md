## ADDED Requirements

### Requirement: Resume note cleared when active again
When a milestone becomes `active` again, by a status change or a checkpoint answer that switches to it, every `Resume:` line under its Notes SHALL be removed, and the command SHALL print the removed note once. Every other line SHALL stay as it was, a `Resume:` line in another section or inside a comment included. Pausing a milestone SHALL keep its note.

#### Scenario: Note cleared by a status change
- **GIVEN** paused `M4` whose Notes hold `Resume: stopped after T3 List view` and the line `My own note.`, and a `Resume:` line in its Log section
- **WHEN** `M4` is set to `active`
- **THEN** `M4` has no `Resume:` line under Notes
- **AND** the command prints `where it stopped (note removed): stopped after T3 List view`
- **AND** `My own note.` and the `Resume:` line in its Log section stay

#### Scenario: Note cleared by a switch
- **GIVEN** paused `M4` with a `Resume:` line under Notes, and a reached checkpoint on `M1`
- **WHEN** the checkpoint answer switches to `M4`
- **THEN** `M4` is active and has no `Resume:` line under Notes

#### Scenario: Note kept when paused
- **GIVEN** active `M4` with a `Resume:` line under Notes
- **WHEN** `M4` is set to `paused`
- **THEN** the `Resume:` line stays
