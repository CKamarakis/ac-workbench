## MODIFIED Requirements

### Requirement: User's OK before merge on high-risk changes
When the change's Safeguards choose it (recommended when a dimension is rated high), the report SHALL include an item "your OK before merge", which stays open until the user gives it and verify records it with the date. It SHALL NOT block the archive; it SHALL be shown at archive like an open decision. The question SHALL name what follows: the archive and each step close would ask about.

#### Scenario: OK recorded
- **GIVEN** a change whose Safeguards choose my OK before merge, and whose tests pass
- **WHEN** I give my OK and verify records it
- **THEN** the report shows the OK with its date

#### Scenario: OK names what follows
- **GIVEN** the change is built in a worktree and the project has a remote
- **WHEN** verify asks for my OK
- **THEN** the question names the archive, the merge, the push and the worktree removal

#### Scenario: Question changed since it was shown
- **GIVEN** the push target or the code changed after the question was shown
- **WHEN** the OK is recorded for the old question
- **THEN** nothing is recorded, and the new question is shown
