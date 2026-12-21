## ADDED Requirements

### Requirement: Components registered at verify
When the design check runs, verify SHALL list every component the change added or changed, including those `/kit:ready` didn't foresee, because by verify the components are in their final form. For each new component with no DESIGN.md entry and not kept local, it SHALL ask the user in one batch: register it or keep it local. Every result SHALL be advisory.

#### Scenario: Unplanned new component
- **GIVEN** a change that added `src/components/ui/chip.tsx` while building, which ready didn't name
- **WHEN** verify runs the design check
- **THEN** it lists the chip and asks: register it or keep it local

#### Scenario: Registered
- **GIVEN** the user answers register for the chip, in a project with the component page
- **WHEN** the answer is written
- **THEN** DESIGN.md gets a Chip entry naming its file, and a Chip story is added in this change

#### Scenario: Registered without a component page
- **GIVEN** the user answers register for the chip, in a project without the component page
- **WHEN** the answer is written
- **THEN** DESIGN.md gets a Chip entry naming its file, and no story is written

#### Scenario: Kept local
- **GIVEN** the user answers keep it local for the chip
- **WHEN** a later change edits the chip and verify runs
- **THEN** the chip is not asked about again

#### Scenario: Registered component changed
- **GIVEN** a change added a `size` option to the registered Button
- **WHEN** verify runs the design check
- **THEN** it reports whether the Buttons entry and its story show the new option, as advisory

#### Scenario: Story missing or asking for a missing section
- **GIVEN** a project with the component page, a DESIGN.md entry with no story, and a story asking for a section DESIGN.md no longer has
- **WHEN** verify runs the design check
- **THEN** it lists both, advisory

#### Scenario: Confirmed at ready but not registered
- **GIVEN** ready recorded the segmented control as to be registered, and the build added no DESIGN.md entry for it
- **WHEN** verify runs the design check
- **THEN** it lists the segmented control as not registered yet, advisory

### Requirement: Story tests at verify
When the project has the component page and the change added or changed UI files, verify SHALL run the story tests and report failures and accessibility warnings as advisory. They SHALL NOT block the archive.

#### Scenario: Font check fails
- **GIVEN** a change that broke the app's font in the component page
- **WHEN** verify runs
- **THEN** the report lists the failing font story test, advisory

#### Scenario: No component page
- **GIVEN** a project without the component page
- **WHEN** verify runs
- **THEN** no story tests run, and nothing about them is reported
