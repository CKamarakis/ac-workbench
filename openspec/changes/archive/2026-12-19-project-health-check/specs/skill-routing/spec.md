## ADDED Requirements

### Requirement: Health check offered before a release
The routing block SHALL tell the agent to offer `/kit:health` once when the user asks to tag or release a version, and to go on without it on a no.

#### Scenario: Release asked
- **GIVEN** a project with the kit's routing block
- **WHEN** the user asks to tag a release
- **THEN** the agent offers `/kit:health` once before tagging, and tags without it on a no
