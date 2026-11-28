## MODIFIED Requirements

### Requirement: First steps when the project is new
When nothing is under way or queued and the project has no notes, PRDs or changes, status SHALL end by offering two first steps: `/kit:capture` to save ideas and notes, or `/openspec-explore` to explore an idea the user already has.

#### Scenario: Empty project
- **GIVEN** a project the kit just set up, with nothing in it yet
- **WHEN** the user runs `/kit:status`
- **THEN** the last line offers `/kit:capture` and `/openspec-explore`, each with what it's for
