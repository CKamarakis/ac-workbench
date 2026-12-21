## ADDED Requirements

### Requirement: New components named at ready
When reuse first runs for a UI change, the readiness check SHALL also name the new components the change will add that look reusable (a building block another screen would reach for), and ask the user to confirm each one in the same batch as the other decisions. Confirmed components SHALL be recorded in the change's Reuse section as to be registered. A component the user calls a one-off SHALL be recorded as local.

#### Scenario: New component confirmed
- **GIVEN** a web-ui change whose tasks add `src/components/ui/segmented-control.tsx`, and DESIGN.md has no entry for it
- **WHEN** the readiness check runs reuse first
- **THEN** it names the segmented control as a new reusable component, and on the user's yes the Reuse section records it as to be registered

#### Scenario: One-off screen part
- **GIVEN** the user says the new component is only for one screen
- **WHEN** the readiness check ends
- **THEN** the Reuse section records it as local, and nothing asks to register it later

#### Scenario: No new components
- **GIVEN** a UI change that only uses existing components
- **WHEN** the readiness check runs reuse first
- **THEN** no new-component question is asked
