## MODIFIED Requirements

### Requirement: Safeguards picked per change
The readiness check SHALL rate the change on three dimensions (reach, undo and safety), each low, medium or high, with the reason for each rating. The user SHALL be able to accept the recommended safeguards or change any part of them. The choice and the ratings with their reasons SHALL be written into a `## Safeguards` section of `design.md`. When the change has no `design.md` yet, the check SHALL say to write the design first and SHALL NOT create one.

#### Scenario: Low-risk change
- **GIVEN** the design changes one skill's text and its one spec, and no shared module
- **WHEN** the readiness check runs
- **THEN** reach, undo and safety are low, each with its reason, and the recommendation is the current flow plus the scenario-to-test check

#### Scenario: Shared module
- **GIVEN** the tasks change a module that three other scripts import
- **WHEN** the readiness check runs
- **THEN** reach is medium with that reason, and the recommendation adds a worktree and the review against the spec

#### Scenario: Keyword alone
- **GIVEN** the proposal mentions "session start" but nothing touches sessions or permissions
- **WHEN** the readiness check runs
- **THEN** safety stays low

#### Scenario: User changes the recommendation
- **GIVEN** the recommendation includes a worktree
- **WHEN** I choose to build in the branch instead
- **THEN** `design.md`'s Safeguards section records the ratings, the recommendation and my choice

#### Scenario: No design yet
- **GIVEN** the change has no `design.md`
- **WHEN** the safeguards are recorded
- **THEN** I'm told to write the design first, and no `design.md` is created

#### Scenario: Plan doesn't say
- **GIVEN** the design names a module but not who uses it
- **WHEN** the readiness check rates reach
- **THEN** it reads which files import that module, and the reason says so

## ADDED Requirements

### Requirement: Reach rating
Reach SHALL rate what depends on what the change touches. Low: one spec, and no file that other files import changes. Medium: two or more specs, or a shared module changes. High: a contract others rely on changes (command flags or output, file formats, skill names, hook behaviour). The check SHALL read the files the plan names only when the plan doesn't say who depends on them.

#### Scenario: Command flags change
- **GIVEN** the tasks remove a flag from a script that a skill calls
- **WHEN** the readiness check rates reach
- **THEN** reach is high, and the reason names the flag

### Requirement: Undo and safety ratings
Undo SHALL be low when reverting the commits undoes the change fully, and high when it writes outside the repository (data, state, installed configuration, deleted user files, migrations). Safety SHALL be low, unless the change touches secrets, permissions, blocking hooks, user data or network writes, which is high.

#### Scenario: Migration
- **GIVEN** the tasks add a database migration
- **WHEN** the readiness check rates undo
- **THEN** undo is high, because reverting the commits doesn't undo the data change

### Requirement: Ratings come from the plan
The ratings SHALL come from `design.md` and `tasks.md`. A word in the text (for example "payments" or "session") SHALL NOT change a rating on its own. The cut-offs are defaults, to be calibrated on real changes.

#### Scenario: Payments named in passing
- **GIVEN** the proposal says "unlike payments, this needs no review" and nothing touches payments
- **WHEN** the readiness check rates safety
- **THEN** safety stays low

### Requirement: Safeguards recommended from the ratings
The check SHALL recommend: all low, the current flow plus the scenario-to-test check. Any medium, also a worktree and a review against the spec at verify. Any high, also edge-case probes, medium security findings blocking and the user's OK before merge. It SHALL recommend the spec review after each task group at any high rating, or with 5 or more task groups (a first cut-off), stating why. It SHALL NOT offer subagent builds.

#### Scenario: High rating
- **GIVEN** safety is rated high
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation adds edge-case probes, medium security findings blocking, the user's OK before merge and the spec review after each task group

#### Scenario: Many task groups
- **GIVEN** all ratings are low or medium, and `tasks.md` has 6 task groups
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation includes the spec review after each task group, with "6 task groups" as the reason

#### Scenario: Subagents not offered
- **GIVEN** the tasks are independent and long
- **WHEN** the readiness check recommends safeguards
- **THEN** it doesn't offer a subagent build or Superpowers
