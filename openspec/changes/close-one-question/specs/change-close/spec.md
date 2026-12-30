## MODIFIED Requirements

### Requirement: One question before anything leaves the machine
Close SHALL ask one question that names every step that applies (merge `<branch>` into `<base>`, push `<branch>` to `<remote>/<target>`, remove the worktree, mark the PRD as Shipped, mark the milestone as done) and SHALL run only what the yes covers. The user SHALL be able to leave out the PRD or the milestone. On a no it SHALL do none of them and say how to run them later. It SHALL NOT include a release.

#### Scenario: User says no
- **WHEN** the user answers no to "Merge wt/add-x into main, push main to origin/main, remove the worktree?"
- **THEN** nothing is merged, pushed or removed, and the summary lists the commands to do it later

#### Scenario: PRD and milestone finished
- **GIVEN** `add-x` is archived in its worktree, its PRD is Building with no other active change, and its milestone has no open task
- **WHEN** close asks its question
- **THEN** the one question names the merge, the push, the worktree, the PRD as Shipped and the milestone as done

#### Scenario: One left out
- **GIVEN** the question names the PRD and the milestone
- **WHEN** the user leaves out the PRD
- **THEN** the milestone is marked done, and the PRD stays Building

#### Scenario: Not finished yet
- **GIVEN** the milestone has an open task, and another active change is planned from the same PRD
- **WHEN** close asks its question
- **THEN** it names neither

#### Scenario: No PRD and no roadmap
- **GIVEN** a project without PRDs or a roadmap
- **WHEN** close asks its question
- **THEN** it names only the merge, the push and the worktree removal that apply

## ADDED Requirements

### Requirement: Earlier OK counts at close
When the user's OK before merge named steps, close SHALL run those steps without asking again, and SHALL ask only about steps the OK didn't name. The OK SHALL count only on the computer it was given on, while the code is the same and verify passed. When the merge applies and the OK didn't name it, close SHALL ask about everything.

#### Scenario: OK covers everything
- **GIVEN** the user's OK named the archive, merge, push and worktree removal, and the code is the same
- **WHEN** close runs after the archive
- **THEN** it asks nothing and runs the named steps

#### Scenario: Code changed since the OK
- **GIVEN** a source file changed after the OK
- **WHEN** close runs
- **THEN** it asks its full question

#### Scenario: Push the OK did not name
- **GIVEN** the OK named the merge and the worktree removal, and a remote was added later
- **WHEN** close runs
- **THEN** it asks only about the push
