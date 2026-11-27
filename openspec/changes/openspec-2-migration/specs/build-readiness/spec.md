## MODIFIED Requirements

### Requirement: Readiness never blocks
The readiness check SHALL only warn. It SHALL end by saying the build can go ahead, and how many decisions are still open. No kit hook or skill SHALL stop `/openspec-apply-change` because of the readiness check or open decisions.

#### Scenario: Open items at apply
- **GIVEN** a change with two open decisions
- **WHEN** the user runs `/openspec-apply-change`
- **THEN** the apply runs
