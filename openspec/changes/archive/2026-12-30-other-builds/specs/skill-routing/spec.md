## ADDED Requirements

### Requirement: Waiting for another change
A proposal MAY hold a line `Waits for: <change>, <change>`. The next step for that change SHALL say for each one whether it is merged, meaning archived in the main checkout. It SHALL NOT stop the user from going on.

#### Scenario: Not merged yet
- **GIVEN** `add-b` waits for `add-a`, which is still active
- **WHEN** next runs for `add-b`
- **THEN** it gives the usual step, and says that `add-a` isn't merged yet

#### Scenario: Merged now
- **GIVEN** `add-a` is archived in the main checkout, and the worktree of `add-b` doesn't have it yet
- **WHEN** next runs in that worktree
- **THEN** it says `add-a` is merged, and to bring main into this branch

#### Scenario: Unknown name
- **GIVEN** `add-b` waits for `ad-a`, and no change has that name
- **WHEN** next runs for `add-b`
- **THEN** it says no change with that name was found
