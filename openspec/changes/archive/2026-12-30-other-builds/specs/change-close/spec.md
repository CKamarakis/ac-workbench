## ADDED Requirements

### Requirement: Waiting changes named after the merge
Once the change is archived in the main checkout, the close summary SHALL name the open changes whose proposals wait for it, with their folders and what each one still waits for.

#### Scenario: One change was waiting
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** close has merged `add-a`
- **THEN** the summary names `add-b` and its folder

#### Scenario: Not merged
- **GIVEN** `add-b` waits for `add-a`
- **WHEN** the user says no to the merge
- **THEN** the summary doesn't say that `add-b` can go on

#### Scenario: Waits for two
- **GIVEN** `add-b` waits for `add-a` and `add-c`, and `add-c` isn't merged
- **WHEN** close has merged `add-a`
- **THEN** the summary says `add-b` still waits for `add-c`
