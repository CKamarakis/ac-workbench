# Spec Delta

## ADDED Requirements

### Requirement: Strict validation on every readiness check
The readiness check SHALL run `openspec validate <change> --strict` every time, also when it edited nothing, and fix what it reports, including a requirement over OpenSpec's length limit (examples moved into scenarios, or the requirement split into ones that each state one behaviour).

#### Scenario: Long requirement and no edits
- **GIVEN** a change with one requirement over 500 characters and no gaps to answer
- **WHEN** the readiness check runs
- **THEN** validation reports the long requirement and the check splits it before saying the change is ready
