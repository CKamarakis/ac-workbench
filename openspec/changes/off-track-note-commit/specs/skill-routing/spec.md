## MODIFIED Requirements

### Requirement: The user's word wins over the track
The routing block SHALL tell the agent to stay on the session's track, to follow the user's instruction at once when it differs (a switch, or an off-track fix), and to record off-track work afterwards with one `roadmap.mjs note` line instead of stopping for a drift entry. When the fix is committed, the note SHALL go in the same commit.

#### Scenario: Off-track fix
- **WHEN** an agent on M28 is asked to fix an unrelated bug
- **THEN** it fixes it without asking for a drift entry and adds one note line to M28

#### Scenario: Off-track fix committed
- **GIVEN** an agent on M7 is asked to make an unrelated fix and commit it
- **WHEN** it commits the fix
- **THEN** the note line in M7's milestone file is in the same commit
