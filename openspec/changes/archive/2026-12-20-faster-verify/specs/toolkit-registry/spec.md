## ADDED Requirements

### Requirement: Policy commands that run only when present
A policy command SHALL be able to list other names for the same script, and SHALL be able to run only when the project has one of those scripts, or only when verify offers it and the user says yes. A command marked to run only when present SHALL add no item when the project has none of its names.

#### Scenario: Other script names
- **GIVEN** the type check is listed as `typecheck` with the other name `type-check`
- **WHEN** a project has only `type-check`
- **THEN** verify runs `npm run type-check` for it

#### Scenario: Script not there
- **GIVEN** the lint command runs only when present
- **WHEN** a project has no lint script
- **THEN** verify adds no item for lint

### Requirement: Web-ui policy runs the checks that broke later
The `web-ui` policy SHALL add, after `test` and `test:integration`: a type check and browser tests, required when present; lint, optional when present; and a build that runs only when offered and is required when it runs.

#### Scenario: web-ui policy commands
- **WHEN** the registry is validated
- **THEN** `web-ui` lists the type check and browser tests as required when present, lint as optional when present, and the build as run only when offered
