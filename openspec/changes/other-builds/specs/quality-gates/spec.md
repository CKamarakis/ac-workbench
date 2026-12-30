## ADDED Requirements

### Requirement: Another test run is named
Before it runs tests, verify SHALL say when another verify run is going in this project on this computer, and the user SHALL be offered to wait for it. Waiting SHALL end when the other run ends or stops, and after an hour at most. The report SHALL be there while it waits, so reviews can be recorded. Two runs that both wait SHALL start one after the other. A run that ended, was stopped or crashed SHALL NOT count.

#### Scenario: Second verify
- **GIVEN** verify is running the tests of `add-a`
- **WHEN** verify starts for `add-b` in another worktree
- **THEN** it names the run of `add-a` and offers to wait

#### Scenario: Waiting
- **GIVEN** the user chose to wait
- **WHEN** the run of `add-a` ends
- **THEN** the tests of `add-b` start

#### Scenario: Crashed run
- **GIVEN** the run of `add-a` crashed
- **WHEN** verify starts for `add-b`
- **THEN** it names no other run and doesn't wait
