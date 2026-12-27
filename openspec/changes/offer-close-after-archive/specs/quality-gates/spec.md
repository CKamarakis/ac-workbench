# Spec Delta

## MODIFIED Requirements

### Requirement: Docs page rebuild at archive
In a kit project, once a change has been archived, the kit SHALL tell the agent to end its reply by asking the user whether to close it now, and to run `/kit:close` itself on a yes. The message SHALL say that close rebuilds the docs page when the project has a `knowledge/docs/` folder. When OpenSpec's archive workflow offers the kit's close action, that SHALL count as the one question. It SHALL NOT block for this.

#### Scenario: Project with a docs page
- **GIVEN** `verify.md` has result `pass`, the project has `knowledge/docs/index.html`, and its OpenSpec config has no kit close action
- **WHEN** the agent runs `openspec archive add-x`
- **THEN** the archive runs, and then the agent is told to ask whether to close `add-x` now, and that close rebuilds the docs page

#### Scenario: Project without docs
- **GIVEN** the project has no `knowledge/docs/` folder and no kit close action
- **WHEN** the archive goes ahead
- **THEN** the agent is told to ask whether to close the change now, with no docs page step

#### Scenario: Close action configured
- **GIVEN** the project's `openspec/config.yaml` has the kit's `change.archive.completed` action
- **WHEN** the archive goes ahead
- **THEN** the agent is told that the archive workflow's own offer is the same question, so the user isn't asked twice

## ADDED Requirements

### Requirement: Close question only after a finished archive
The close message SHALL be sent only when the change is in the archive folder and no longer active. It SHALL also be sent when the archive was a folder move whose source is written with variables, as long as the target names the archived folder.

#### Scenario: First step of the archive skill
- **WHEN** the agent runs `openspec instructions archive --change add-x` and `add-x` is still active
- **THEN** no close message is sent

#### Scenario: Archive failed
- **WHEN** `openspec archive add-x` fails and `add-x` stays active
- **THEN** no close message is sent

#### Scenario: Move written with variables
- **WHEN** the agent runs `mv "$ROOT" "$DIR/archive/2026-12-27-add-x"` and `add-x` is now archived
- **THEN** the agent is told to ask whether to close `add-x` now

#### Scenario: Reading the archive
- **WHEN** the agent lists or reads `openspec/changes/archive/2026-12-27-add-x`
- **THEN** no close message is sent
