# toolkit-registry Specification

## Purpose
A single source of truth listing every tool the kit knows about: why it is there, how it scored, what it costs, which phase it owns and its current verdict. Other kit capabilities read from it.

## Requirements

### Requirement: Registry entries carry required fields
Each registry entry SHALL include:
- name
- source (where it installs from)
- tier: `global`, `project` or `project-type:<type>`
- reason (why it is in the kit)
- cost: `free`, `free-tier`, `paid` or `uses-claude-quota`
- status: `trial`, `adopted`, `dropped` or `later`
- rubric notes covering problem fit, overlap, context cost, run cost, trust, reversibility and license
- reviewed version and review date

#### Scenario: Complete entry passes validation
- **WHEN** the registry contains an entry with every required field filled
- **THEN** validation reports the entry as valid

#### Scenario: Missing field is reported
- **WHEN** an entry lacks a required field (e.g. `reason`)
- **THEN** validation fails and names the entry and the missing field

#### Scenario: Invalid enum value is reported
- **WHEN** an entry has `status: maybe`
- **THEN** validation fails and lists the allowed status values

### Requirement: Registry records verdict history
Each entry SHALL keep an ordered history of verdicts. Each verdict records its date, the resulting status, a short rationale, and optionally a reference to the eval results that support it. Existing history entries SHALL NOT be rewritten when a new verdict is added.

#### Scenario: New verdict appended
- **WHEN** a trial ends and a verdict is recorded for a tool
- **THEN** the verdict is appended to that tool's history and the entry's status matches the latest verdict

#### Scenario: Status without supporting verdict
- **WHEN** an entry's status differs from its latest verdict's status
- **THEN** validation fails and reports the mismatch

### Requirement: Registry declares phase ownership
Entries MAY declare the workflow phases they own, for each owned phase the skill or command to use, the skills of theirs that are skipped, and the tools they overlap with. Validation SHALL fail when two `adopted` or `trial` entries own the same phase without an overlap resolution recorded on at least one of them.

#### Scenario: Unresolved phase conflict
- **WHEN** two adopted tools both declare ownership of phase `plan` and neither records the overlap
- **THEN** validation fails and names both tools and the phase

#### Scenario: Resolved overlap passes
- **WHEN** two tools touch the same phase and one lists the other under `overlaps` with the conflicting skill under `skip_skills`
- **THEN** validation passes

### Requirement: Entries declare how to check and install
Each entry with status `adopted` or `trial` SHALL declare a scope, a check that tells whether the tool is present, and install instructions for Windows (`win32`), macOS (`darwin`) and Linux (`linux`). Validation SHALL fail when an adopted or trial entry lacks any of these.

#### Scenario: Missing install data
- **WHEN** an adopted entry has no check or no install instructions
- **THEN** validation fails and names the entry and the missing field

#### Scenario: Later entry without install data
- **WHEN** an entry with status `later` has no install instructions
- **THEN** validation passes for that entry

#### Scenario: Platform missing
- **GIVEN** an adopted entry with `win32` and `darwin` install commands and no `linux` or `all`
- **WHEN** the registry is validated
- **THEN** validation fails and names the entry and `install.linux`

#### Scenario: One command for every platform
- **GIVEN** an adopted entry whose only install key is `all: npm install -g @fission-ai/openspec`
- **WHEN** the registry is validated
- **THEN** validation passes, and setup uses that command on Windows, macOS and Linux

#### Scenario: Unknown platform key
- **GIVEN** an entry with an install key `mac`
- **WHEN** the registry is validated
- **THEN** validation fails and names `install.mac` as unknown

#### Scenario: Scope values
- **WHEN** an entry declares its scope
- **THEN** the scope is `machine` (installed once per machine: command-line tools, the kit plugin, plugin marketplaces) or `project` (enabled per project by the starter)
- **AND** any other scope value fails validation

#### Scenario: Platform keys and the all key
- **WHEN** an entry gives install instructions
- **THEN** a platform key gives that platform's command, and an `all` key gives one command for every platform that has no key of its own
- **AND** install keys other than `win32`, `darwin`, `linux` and `all` fail validation

### Requirement: Registry is human-readable and hand-editable
The registry SHALL be a single plain-text file in the kit repository that a person can read and edit in any text editor, and SHALL be validated by one command that exits non-zero on any error.

#### Scenario: Validation command result
- **WHEN** the validation command runs on a registry with at least one error
- **THEN** it prints each error with its location and exits with a non-zero code

### Requirement: Test policy per project type
The registry SHALL define, for each project type (and for `none`), a test policy:
- the test commands to run, by `package.json` script name (e.g. `test`, `test:integration`), each marked required or optional;
- whether a missing required test command is a hard failure;
- advisory checks that run on every verify (browser checks are not among them; they run only on request).

The registry validator SHALL reject a policy that names an unknown project type, or that has no commands.

#### Scenario: web-ui policy
- **WHEN** the registry is validated
- **THEN** `web-ui` has a required `test` command, an optional `test:integration` command, and no browser check in its advisory list

#### Scenario: Invalid policy
- **WHEN** a policy names a type that no tool uses and that isn't `none`
- **THEN** validation fails, naming the type

### Requirement: Nothing to install
An entry whose tool needs no installation (it is part of Claude Code, or it runs through `npx` on demand) SHALL declare `install: none` and a short `install_note` saying why. Setup and the starter SHALL report such a tool as needing nothing and SHALL never run its install. Validation SHALL accept `none` in place of the per-platform commands.

#### Scenario: Built-in tool missing its check
- **GIVEN** the entry `claude-code-builtins` with `install: none` and a check that fails on this machine
- **WHEN** setup runs
- **THEN** setup runs no install command for it and reports it as nothing to install, with its note

### Requirement: Policy commands that run only when present
A policy command SHALL be able to list other names for the same script, and SHALL be able to run only when the project has one of those scripts, or only when verify offers it and the user says yes. A command marked to run only when present SHALL add no item when the project has none of its names.

#### Scenario: Other script names
- **GIVEN** the type check is listed as `typecheck` with the other name `type-check`
- **WHEN** a project has only `type-check`
- **THEN** verify runs `npm run type-check` for it

#### Scenario: Script not there
- **GIVEN** the lint command runs only when present
- **WHEN** a project has no lint script
- **THEN** verify adds no item for lint

### Requirement: Web-ui policy runs the checks that broke later
The `web-ui` policy SHALL add, after `test` and `test:integration`: a type check and browser tests, required when present; lint, optional when present; and a build that runs only when offered and is required when it runs.

#### Scenario: web-ui policy commands
- **WHEN** the registry is validated
- **THEN** `web-ui` lists the type check and browser tests as required when present, lint as optional when present, and the build as run only when offered
