## ADDED Requirements

### Requirement: Waiting changes named after the merge
Once the change is archived in the main checkout, the close summary SHALL name the open changes whose proposals wait for it, with their folders.

#### Scenario: One change was waiting
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** close has merged `add-a`
- **THEN** the summary names `add-b` and its folder

#### Scenario: Not merged
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** the user says no to the merge
- **THEN** the summary doesn't say that `add-b` can go on
