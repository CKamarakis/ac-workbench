## MODIFIED Requirements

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


#### Scenario: Compacted DESIGN.md
- **GIVEN** the UI review runs, and Impeccable compacted DESIGN.md into its map
- **WHEN** verify runs the design check
- **THEN** it checks the entries and file references in `.impeccable/design-full.md`, not the map
