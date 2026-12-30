## ADDED Requirements

### Requirement: Other builds in status
Status SHALL list the changes being built in this project's other checkouts on this computer, each with its folder, its tasks done and what it waits for, and the verify runs going now. It SHALL show nothing when there are none. It SHALL NOT claim that a session is open.

#### Scenario: Two builds in worktrees
- **GIVEN** `add-a` and `add-b` are built in their own worktrees, and `add-b` waits for `add-a`
- **WHEN** status runs in the main checkout
- **THEN** it lists both with their folders and tasks done, and says `add-a` isn't merged yet

#### Scenario: One session
- **GIVEN** one change under way in the main checkout, with no other worktree and no waiting line
- **WHEN** status runs
- **THEN** it shows no list of other builds

#### Scenario: Stopped test run
- **GIVEN** a verify run was stopped by a crash
- **WHEN** status runs
- **THEN** it doesn't show that run
