# Spec Delta

## MODIFIED Requirements

### Requirement: Docs page rebuild at archive
In a kit project, when the archive gate lets an archive go ahead, it SHALL also tell the agent to suggest `/kit:close` after the spec sync, which rebuilds the docs page when the project has a `knowledge/docs/` folder. When the project's `openspec/config.yaml` holds the kit's close action, the message SHALL say to suggest it only if OpenSpec's archive workflow didn't already offer it (a plain `openspec archive` runs no actions). It SHALL NOT block for this.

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
- **THEN** the agent is told to suggest `/kit:close` only if OpenSpec's archive workflow didn't already offer it, so the user isn't asked twice
