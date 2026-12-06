# Spec Delta

## MODIFIED Requirements

### Requirement: End-to-end smoke test without AI
`npm run smoke` SHALL run the kit's scripts and hooks in workflow order in a new throwaway project in the test area (`../temp` next to the repo when it exists, else the system temp folder, or `KIT_TEST_DIR` when set), with the steps, checks and folders described in the requirements below. It SHALL use the real OpenSpec CLI installed on the machine. It SHALL make no model calls and need no API key or network service.

#### Scenario: All steps pass
- **GIVEN** the kit's scripts work and OpenSpec is installed
- **WHEN** the user runs `npm run smoke`
- **THEN** every step prints `ok` with its name, the run ends with "smoke test passed" and the step count, and the throwaway folders are gone

#### Scenario: OpenSpec missing
- **GIVEN** OpenSpec is not installed
- **WHEN** the user runs `npm run smoke`
- **THEN** it stops before creating anything and says OpenSpec is needed, with its install command

#### Scenario: Another OpenSpec version
- **GIVEN** OpenSpec 1.14.0 is installed and the kit was tested with 1.13.2
- **WHEN** the user runs `npm run smoke`
- **THEN** it prints "OpenSpec 1.14.0 (kit tested with 1.13.2)" before the first step and runs every step as usual

#### Scenario: A step fails
- **GIVEN** a kit script whose output no longer contains the expected line
- **WHEN** the user runs `npm run smoke`
- **THEN** the run stops at that step, prints the step, the command, the expected line and the actual output, exits non-zero, and keeps the throwaway project for inspection

#### Scenario: Archive gate in order
- **GIVEN** the smoke project has a change with all tasks done
- **WHEN** the archive gate is given an `openspec archive` command before verify has passed, and again after
- **THEN** it denies the first and allows the second

## ADDED Requirements

### Requirement: Smoke test steps
The smoke test SHALL cover, in workflow order: project setup, a note, a PRD set to Ready, an OpenSpec change with a proposal, specs (including a nested capability path) and tasks, the flow judge, the readiness scan and decision record, the next-step suggestion at each stage, verify, the archive gate, the OpenSpec archive, and the docs page build and scan.

#### Scenario: Steps in workflow order
- **GIVEN** a smoke run with every step passing
- **WHEN** the run ends
- **THEN** its steps went from project setup to the docs page scan in that order

### Requirement: Smoke step checks
Each smoke step SHALL check its exit code and an expected output line or file, and the run SHALL stop at the first failed step, naming the step, the command, and what was expected and found.

#### Scenario: Stop at the first failure
- **GIVEN** two steps that would fail
- **WHEN** the smoke test runs
- **THEN** only the first one is reported, and no step after it runs

### Requirement: Smoke test folders
The smoke test SHALL NOT write outside the throwaway project and a throwaway home folder, and SHALL delete them after a pass and keep them after a failure, printing their path.

#### Scenario: Throwaway folders kept after a failure
- **GIVEN** a smoke run that fails at a step
- **WHEN** the run stops
- **THEN** the throwaway project is still there and its path is printed, and nothing outside the throwaway folders was written
