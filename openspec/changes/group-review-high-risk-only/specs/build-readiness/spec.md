## MODIFIED Requirements

### Requirement: Safeguards recommended from the ratings
The check SHALL recommend: all low, the current flow plus the scenario-to-test check. Any medium, also a worktree and a review against the spec at verify. Any high, also edge-case probes, medium security findings blocking, the user's OK before merge and the spec review after each task group, stating why. The number of task groups SHALL NOT add that review. The user MAY choose it for any change. It SHALL NOT offer subagent builds.

#### Scenario: High rating
- **GIVEN** safety is rated high
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation adds edge-case probes, medium security findings blocking, the user's OK before merge and the spec review after each task group

#### Scenario: Many task groups
- **GIVEN** all ratings are low or medium, and `tasks.md` has 6 task groups
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation doesn't include the spec review after each task group

#### Scenario: Group review chosen by hand
- **GIVEN** all ratings are low, and the user asks for the spec review after each task group
- **WHEN** the safeguards are written
- **THEN** the design lists it as chosen, and not as recommended

#### Scenario: Subagents not offered
- **GIVEN** the tasks are independent and long
- **WHEN** the readiness check recommends safeguards
- **THEN** it doesn't offer a subagent build or Superpowers
