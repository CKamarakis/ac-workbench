# Spec Delta

## ADDED Requirements

### Requirement: Close starts after an archive
With OpenSpec 2.3 or newer, the starter SHALL plan a lifecycle action in `openspec/config.yaml` that runs `/kit:close` for the change after OpenSpec's archive workflow finishes (`change.archive.completed`, mode `suggest`: OpenSpec offers it and runs it on a yes). It SHALL show it as part of the config diff, on the user's yes like any other config change. With an older OpenSpec it SHALL plan no action.

#### Scenario: New project on OpenSpec 2.3
- **GIVEN** an empty folder and OpenSpec 2.3.0 on the machine
- **WHEN** the starter plans
- **THEN** the config diff includes a `lifecycle:` block with the kit's close action and its `change.archive.completed` trigger

#### Scenario: OpenSpec 2.2
- **GIVEN** OpenSpec 2.2.0 on the machine
- **WHEN** the starter plans
- **THEN** no `lifecycle:` block is planned, and the rest of the config plan is unchanged

### Requirement: Existing lifecycle actions kept
When the config already has a `lifecycle:` block, the starter SHALL add the kit's action and trigger to it and keep every other action and trigger. When the block isn't one it can safely add to, or already holds an action with the kit's id that differs, it SHALL show a conflict with the lines to add by hand and change nothing. The planned config SHALL pass `openspec lifecycle actions`.

#### Scenario: User has their own action
- **GIVEN** `openspec/config.yaml` has a `lifecycle:` block with the user's `start-issue` action on `change.apply.before`
- **WHEN** the starter re-syncs
- **THEN** the diff adds the kit's close action and trigger, and `start-issue` and its trigger stay as they were

#### Scenario: Re-sync with the action already there
- **GIVEN** the config already has the kit's close action and trigger, unchanged
- **WHEN** the starter re-syncs
- **THEN** the config is shown as unchanged
