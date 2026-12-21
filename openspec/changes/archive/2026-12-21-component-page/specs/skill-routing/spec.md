## ADDED Requirements

### Requirement: Registration while building
The routing block SHALL tell the agent that, during `/openspec-apply-change`, a component the change's Reuse section marks to be registered gets its DESIGN.md entry, and its story when the project has the component page, in the same change.

#### Scenario: Confirmed component built
- **GIVEN** a change whose Reuse section marks the segmented control to be registered, in a project with the component page
- **WHEN** the build adds `src/components/ui/segmented-control.tsx`
- **THEN** the same change adds a DESIGN.md entry naming that file and a story for it

#### Scenario: Rule in the routing block
- **GIVEN** a project re-synced with the kit
- **WHEN** CLAUDE.md's routing block is read
- **THEN** it has the registration rule
