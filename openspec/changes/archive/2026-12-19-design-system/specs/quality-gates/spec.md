# Spec Delta

## ADDED Requirements

### Requirement: Design check at verify
When the UI review runs and the project has a DESIGN.md, verify SHALL also check for near-copies among the components the change added or changed, compared with the rest of the project, and for stale DESIGN.md file references. Each result SHALL be recorded in `verify.md` as ADVISORY with the UI review's findings. Hard-coded colours and spacing SHALL come from `/impeccable audit`, which the UI review already runs.

#### Scenario: New near-copy
- **GIVEN** the UI review runs, and the change added a swatch grid that shares its props with `color-grid.tsx`
- **WHEN** verify runs the design check
- **THEN** `verify.md` lists the pair as an advisory near-copy finding

#### Scenario: Stale reference
- **GIVEN** the UI review runs, and a DESIGN.md entry names a file the change deleted
- **WHEN** verify runs the design check
- **THEN** `verify.md` lists that entry as stale, advisory

#### Scenario: UI review dropped
- **GIVEN** a change that names UI files, and the user dropped `ui-review` from its Safeguards
- **WHEN** verify runs
- **THEN** the report says the design check didn't run because the UI review was dropped

#### Scenario: No DESIGN.md
- **GIVEN** the UI review runs and the project has no DESIGN.md
- **WHEN** verify runs
- **THEN** no design check runs, and the existing offer of `/impeccable document` stands

### Requirement: Near-copies found at verify are sorted by the user
Verify SHALL ask the user to sort each near-copy it finds as same thing, variant or different, the same way as the first run, and write the answer to the same places (loose ends, or "Kept apart on purpose"). For a near-copy of something outside the change, it SHALL ask fix now or loose end, with loose end recommended. The design check SHALL never block the archive.

#### Scenario: Copy outside the change
- **GIVEN** verify finds the change's new component copies one the change didn't touch
- **WHEN** it asks
- **THEN** the choices are fix now or loose end, with loose end recommended

#### Scenario: Never blocks
- **GIVEN** the design check found three near-copies the user left unsorted
- **WHEN** verify writes its result
- **THEN** the result isn't `fail` because of them

### Requirement: Common scenario names need the full name or a touched test
The scenario-to-test check SHALL count a test title that has "<capability>: <scenario>" as naming the scenario in any test file. A title with only the bare scenario name SHALL count only in a test file the change touched. Elsewhere it SHALL be listed as unclear, for the agent to check.

#### Scenario: Common name in an untouched test
- **GIVEN** a scenario named "Keyboard" and an older test titled "keyboard opens on a phone" that the change didn't touch
- **WHEN** verify runs the scenario check
- **THEN** the scenario is listed as unclear, not as tested
