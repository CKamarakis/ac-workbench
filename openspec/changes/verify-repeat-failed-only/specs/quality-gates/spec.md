## MODIFIED Requirements

### Requirement: Tests reused on the same code
When the project's code is the same as at the last run (the code fingerprint matches), a new run SHALL keep the result of each script that passed, and SHALL run only the scripts that failed, ran out of time or never ran. The report SHALL say which results were reused and from which date. Everything else SHALL be refreshed. `--fresh` SHALL always run all the tests.

#### Scenario: Re-run only to refresh the report
- **GIVEN** the tests passed and only the docs sync was recorded since
- **WHEN** verify runs again
- **THEN** no test command runs, and the report says the test results were reused

#### Scenario: Code changed
- **GIVEN** a fix changed a source file after the last run
- **WHEN** verify runs again
- **THEN** all the test commands run

#### Scenario: Earlier run failed
- **GIVEN** one script failed or ran out of time on the last run, the others passed, and the code is the same
- **WHEN** verify runs again
- **THEN** only that script runs, and the others keep their results

#### Scenario: Report from another machine
- **GIVEN** a passing `verify.md` is committed on the branch, and the change was never verified on this machine
- **WHEN** verify runs
- **THEN** the tests run, because results are reused only from this machine's own record

## ADDED Requirements

### Requirement: First failure stays visible
When a script failed or ran out of time first and then passed on the same code, the report SHALL say so on every run until the code changes, so a flaky test isn't hidden by a repeat.

#### Scenario: Passed on a repeat
- **GIVEN** a script failed on the last run and the code is the same
- **WHEN** verify runs again and the script passes
- **THEN** the report shows it as passed, and says it failed first and passed on a repeat on the same code

#### Scenario: Kept until the code changes
- **GIVEN** a script passed on a repeat
- **WHEN** verify runs again on the same code, with or without `--fresh`, and the script passes or is reused
- **THEN** the report still says it failed first
