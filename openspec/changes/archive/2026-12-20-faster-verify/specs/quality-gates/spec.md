## MODIFIED Requirements

### Requirement: Review status recorded
For each of the security review and the code review, the report SHALL record how it ran: `ran`, `substitute` (the built-in couldn't run and the agent reviewed the diff itself), `skipped`, or for the security review `not needed` (see "Security review only for risky changes"). `substitute`, `skipped` and `not needed` SHALL carry a note with the reason. A review that isn't recorded, or was skipped, SHALL appear as an advisory item, so a report never looks clean because a review silently didn't run.

#### Scenario: Built-in security review unavailable
- **WHEN** `/security-review` can't run in the environment, and the agent reviews the diff itself
- **THEN** the report shows the security review as `substitute` with the reason, and lists any findings the agent recorded

#### Scenario: Review never recorded
- **WHEN** verify has run but no security review was recorded, and the security review is needed
- **THEN** the report lists "security review not recorded (did it run?)" under advisory

## ADDED Requirements

### Requirement: Recording while the tests run
`verify.mjs run` SHALL write the report before its first test command starts, with the result `running`. From then on, findings, review status, scenario links, the docs sync, resolves and the user's OK SHALL be recordable without waiting for the tests. A `running` report SHALL NOT count as passed.

#### Scenario: Finding recorded during the run
- **GIVEN** `verify.mjs run` has started and its tests are still running
- **WHEN** the agent records a code-review finding
- **THEN** it is recorded, with no "no report yet" error

#### Scenario: Run stopped half way
- **GIVEN** a verify run was stopped before its tests finished
- **WHEN** the archive gate or `/kit:next` reads the report
- **THEN** the result is `running`, the archive stays blocked, and the report says to run verify again

#### Scenario: No report and no run
- **GIVEN** the change has no report and no run has started
- **WHEN** the agent records a finding
- **THEN** it is refused with `no report yet: run "verify.mjs run" first`

#### Scenario: Second run while one is going
- **GIVEN** a verify run of the change is still going
- **WHEN** another verify run starts
- **THEN** it is refused, and the message names the run that is going

#### Scenario: Error after the tests
- **GIVEN** the tests finished, and verify then stopped with an error
- **WHEN** the report is read
- **THEN** it shows a blocking item that names the error, not a run that looks stopped

### Requirement: A finished run keeps what was recorded
When a run ends, it SHALL read the report again and keep everything recorded since it started (findings, review status, scenario links, docs sync, resolves, overrides, the user's OK, a browser check), and SHALL only replace what the run itself produces: the test results and the items it generates.

#### Scenario: Review recorded before the run ends
- **GIVEN** the UI review was recorded as `ran` while the tests were running
- **WHEN** the run ends
- **THEN** the report still shows the UI review as `ran`

#### Scenario: Later run keeps earlier reviews
- **GIVEN** a report with the security and code reviews recorded and one finding resolved
- **WHEN** verify runs again after a fix
- **THEN** the reviews and the resolved finding are still in the report

### Requirement: Tests reused on the same code
When the last run's required tests all passed and the project's code is the same as at that run (the code fingerprint matches), a new run SHALL NOT run the test commands again. It SHALL keep their results, say in the report that they were reused and from which date, and refresh everything else. `--fresh` SHALL always run the tests.

#### Scenario: Re-run only to refresh the report
- **GIVEN** the tests passed and only the docs sync was recorded since
- **WHEN** verify runs again
- **THEN** no test command runs, and the report says the test results were reused

#### Scenario: Code changed
- **GIVEN** a fix changed a source file after the passing run
- **WHEN** verify runs again
- **THEN** the test commands run

#### Scenario: Earlier run failed
- **GIVEN** the last run had a failing required test and the code is the same
- **WHEN** verify runs again
- **THEN** the test commands run

#### Scenario: Report from another machine
- **GIVEN** a passing `verify.md` is committed on the branch, and the change was never verified on this machine
- **WHEN** verify runs
- **THEN** the tests run, because results are reused only from this machine's own record

### Requirement: Records that need no new run
Recording the docs sync SHALL refresh the open-decisions item in the report itself. Recording a scenario link SHALL refresh the scenario section. Neither SHALL need a new test run. A code-review finding recorded without a severity SHALL be recorded as `medium`, and the output SHALL say so.

#### Scenario: Docs sync leaves a decision open
- **GIVEN** a report with no open decisions
- **WHEN** the docs sync records one item as open and its summary is stored
- **THEN** the report lists "1 decision still open" without a new run

#### Scenario: Code finding without a severity
- **WHEN** the agent records a code finding with no `--severity`
- **THEN** it is recorded as `medium`, and the output says the default was used

### Requirement: Security review only for risky changes
Verify SHALL work out whether the security review is needed. It is needed when the change's files touch login or sessions, permissions, stored data (database, migrations, storage), uploads, an API route, middleware or env files, or when the Safeguards rate safety high. Otherwise the run SHALL record the security review as `not needed`, with the reason. The user SHALL still be able to ask for it.

#### Scenario: Copy and layout change
- **GIVEN** a change edits only a component's text and styles, and has no Safeguards rating safety high
- **WHEN** verify runs
- **THEN** the security review is recorded as `not needed: no login, permission, data, upload or API files`, and no advisory item asks for it

#### Scenario: Upload route changed
- **GIVEN** a change edits `app/api/upload/route.ts`
- **WHEN** verify runs
- **THEN** the security review is needed, and the report lists it as not recorded until it runs

#### Scenario: User asks anyway
- **GIVEN** the security review was recorded as `not needed`
- **WHEN** the user asks for it and it runs
- **THEN** the report records it as `ran`, with its findings

### Requirement: Fix all checked before a re-run
When the user asks to fix all the findings of a verify round, every open finding and every loose end from that round SHALL be either fixed and resolved with a note, or kept with the user's reason. The verify script SHALL list the open findings by id, and the list SHALL be empty of unanswered items before verify runs again.

#### Scenario: One of four left
- **GIVEN** the user said "fix all" to four findings, and three are resolved
- **WHEN** the agent is about to run verify again
- **THEN** the open list shows the fourth, and the agent fixes it or names why it stays before the run

#### Scenario: Kept with a reason
- **GIVEN** the user decides one finding stays as it is
- **WHEN** it is kept with their reason
- **THEN** it leaves the open list, and the report shows it as kept with the reason

### Requirement: Type check, browser tests and build in verify
In a web-ui project, verify SHALL run the type check and the browser tests when the project has the script, and a failure SHALL be HARD. Lint SHALL run the same way, and a failure SHALL be ADVISORY. A missing script SHALL add no item.

#### Scenario: Type error
- **GIVEN** the project has a `typecheck` script and the change adds a type error
- **WHEN** verify runs
- **THEN** the result is `fail`, with a HARD item naming `typecheck`

#### Scenario: Lint warning
- **GIVEN** the project has a `lint` script that fails
- **WHEN** verify runs
- **THEN** the lint failure is advisory and the result can still be `pass`

#### Scenario: No browser test script
- **GIVEN** the project has no browser test script
- **WHEN** verify runs
- **THEN** no item is added for it

### Requirement: Build offered on risky changes
In a web-ui project with a `build` script, verify SHALL offer the build once when the change adds a dependency or touches config files or pages, and SHALL run it only on a yes, or when the user asks. A failed build SHALL be HARD.

#### Scenario: New dependency
- **GIVEN** the change adds a package to `package.json`
- **WHEN** verify runs
- **THEN** it offers the build once, naming the new package as the reason

#### Scenario: Component-only change
- **GIVEN** the change edits one component and nothing else
- **WHEN** verify runs
- **THEN** the build isn't offered and doesn't run
