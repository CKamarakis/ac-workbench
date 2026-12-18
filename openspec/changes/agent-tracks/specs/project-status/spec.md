## ADDED Requirements

### Requirement: Status marks the session's track
`/kit:status` SHALL report the session's track (ID, source) when one is found, and list that track first in Now, marked "this session".

#### Scenario: Two tracks
- **WHEN** M28 and M21 are active and the session's track is M21
- **THEN** status lists M21 first in Now, marked "this session"
