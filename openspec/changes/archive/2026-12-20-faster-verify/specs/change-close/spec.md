## ADDED Requirements

### Requirement: CI result after the push
After close pushes to a GitHub remote, it SHALL read the CI runs for the pushed commit with `gh` and say whether CI passed, failed or is still running, with a link to each run. A failed run SHALL come first in the summary. While runs are still going, close SHALL offer once to wait for them and report the result. Close SHALL NOT re-run CI or change anything.

#### Scenario: CI failed
- **GIVEN** close pushed commit `abc1234`, and its CI run failed
- **WHEN** close shows the summary
- **THEN** the first line says CI failed on `abc1234`, with the run's name and link

#### Scenario: CI still running
- **GIVEN** the CI run for the pushed commit is still going
- **WHEN** close shows the summary
- **THEN** it says CI is running, with the link, and offers to wait and report the result

#### Scenario: CI can't be read
- **GIVEN** `gh` isn't installed, the remote isn't on GitHub, or the project has no CI runs for the commit
- **WHEN** close finishes a push
- **THEN** the summary says in one line that CI wasn't checked, and why

#### Scenario: Nothing pushed
- **WHEN** the user said no to the one question
- **THEN** close doesn't read CI
