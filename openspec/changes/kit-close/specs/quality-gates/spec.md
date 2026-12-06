# Spec Delta

## MODIFIED Requirements

### Requirement: Docs page rebuild at archive
In a kit project, when the archive gate lets an archive go ahead, it SHALL also tell the agent to suggest `/kit:close` after the spec sync, which rebuilds the docs page when the project has a `knowledge/docs/` folder. When the project's `openspec/config.yaml` already runs `/kit:close` after an archive (the kit's lifecycle action), the gate SHALL add no such message. It SHALL NOT block for this.

#### Scenario: Project with a docs page
- **GIVEN** `verify.md` has result `pass`, the project has `knowledge/docs/index.html`, and its OpenSpec config has no kit close action
- **WHEN** the agent runs `openspec archive add-x`
- **THEN** the archive runs, and the agent is told to suggest `/kit:close add-x`, which rebuilds the docs page

#### Scenario: Project without docs
- **GIVEN** the project has no `knowledge/docs/` folder and no kit close action
- **WHEN** the archive goes ahead
- **THEN** the agent is told to suggest `/kit:close`, with no docs page step

#### Scenario: Close action configured
- **GIVEN** the project's `openspec/config.yaml` has the kit's `change.archive.completed` action
- **WHEN** the archive goes ahead
- **THEN** the gate adds no close message, since OpenSpec's archive workflow already starts `/kit:close`
