# Spec Delta

## ADDED Requirements

### Requirement: Reuse first for UI changes
In a web-ui project, when the change's `design.md` or `tasks.md` names UI files, the readiness check SHALL show the components and tokens from DESIGN.md that fit the change, found through Impeccable's `design-lookup`, and any near-copy the planned files would create. A word in the text SHALL NOT trigger it on its own. Changes with no UI files SHALL see nothing about it.

#### Scenario: UI change with a DESIGN.md
- **GIVEN** a web-ui project whose DESIGN.md lists a colour choice entry with its file, and a change whose `tasks.md` names `src/components/plans/label-colour.tsx` for picking a colour
- **WHEN** the readiness check runs
- **THEN** it shows the colour choice entry and its file as the component to reuse

#### Scenario: No UI files
- **GIVEN** a web-ui project and a change whose plan only names `scripts/migrate.mjs`
- **WHEN** the readiness check runs
- **THEN** nothing about reuse or the design system is shown

### Requirement: Planned merges not recommended
A component that an open design-system loose end plans to merge into another SHALL NOT be recommended as it is by the reuse list: the readiness check SHALL name the loose end and recommend the component it merges into.

#### Scenario: Component due to merge
- **GIVEN** an open design-system loose end "Merge ColorGrid, TonePicker (`src/components/canvas/color-grid.tsx`, `src/components/plans/tone-picker.tsx`) into ColorGrid", and a change that would reuse `TonePicker`
- **WHEN** the readiness check builds the reuse list
- **THEN** it names the loose end and recommends `ColorGrid`, not `TonePicker` as it is

### Requirement: Reuse answers recorded in design.md
The user's reuse answers SHALL be written to a "Reuse" section in the change's `design.md`, one line per component the change will use or extend, so the build follows them. A near-copy the user accepts on purpose SHALL be recorded there with its reason.

#### Scenario: Answers written
- **GIVEN** the user confirms the change will use the colour choice component
- **WHEN** the readiness check ends
- **THEN** `design.md` has a Reuse section naming that component's file

#### Scenario: Near-copy accepted
- **GIVEN** the user keeps a new component that looks like an existing one, saying it does a different job
- **WHEN** the readiness check ends
- **THEN** the Reuse section names both and the user's reason

### Requirement: First run offered once
When a UI change triggers reuse first and the project has no DESIGN.md, or its Components entries name no files, the readiness check SHALL offer `/kit:design-system` once for that change. On a no it SHALL go on without the reuse list and SHALL not offer again for that change.

#### Scenario: No DESIGN.md
- **GIVEN** a web-ui project with no DESIGN.md and a change naming UI files
- **WHEN** the readiness check runs
- **THEN** it offers `/kit:design-system` once

#### Scenario: Declined
- **GIVEN** the user said no to the first run for this change
- **WHEN** the readiness check runs again for it
- **THEN** it doesn't offer it again
