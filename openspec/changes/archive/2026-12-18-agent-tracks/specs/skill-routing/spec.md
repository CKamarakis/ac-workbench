## ADDED Requirements

### Requirement: Next answers for the session's track
`/kit:next` SHALL answer for the session's track when one is found: on a milestone track it works only on active changes linked to that milestone, otherwise names the track's first open task prefixed "For <ID>:", says when it is the last one, and when none is left says so, lists the other tracks and asks the user what to pick. With no track found and two or more active milestones (and no change named), it SHALL ask once which track the session is on. With one active milestone it SHALL behave as before.

#### Scenario: Stays on the track
- **WHEN** the session's track is M28 with T2 and T3 open, M21 is also active, and the user asks for next
- **THEN** next names "For M28: T2 ..." and never an M21 task

#### Scenario: Last task
- **WHEN** M28 has only T3 open
- **THEN** next names T3 and says it is the last one on M28

#### Scenario: Out of tasks
- **WHEN** M28 has no open tasks
- **THEN** next says M28 has no open tasks, lists the other active or planned tracks, and asks the user what to pick

#### Scenario: Track unknown
- **WHEN** no track is found, M28 and M21 are active, and no change is named
- **THEN** next asks which track this session is on, listing M28 and M21, and the skill remembers the answer with `roadmap.mjs track --set`

### Requirement: The user's word wins over the track
The routing block SHALL tell the agent to stay on the session's track, to follow the user's instruction at once when it differs (a switch, or an off-track fix), and to record off-track work afterwards with one `roadmap.mjs note` line instead of stopping for a drift entry.

#### Scenario: Off-track fix
- **WHEN** an agent on M28 is asked to fix an unrelated bug
- **THEN** it fixes it without asking for a drift entry and adds one note line to M28
