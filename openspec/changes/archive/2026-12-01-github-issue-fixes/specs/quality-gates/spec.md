# Spec Delta

## ADDED Requirements

### Requirement: Archive gate reads the session's project folder
The kit's hooks SHALL read the project the session is working in: the nearest folder at or above the session's current folder that holds `.claude/kit.json` or `openspec/`. When no such folder exists, they SHALL use the folder Claude Code was started in. A folder counts as a kit project when it holds `.claude/kit.json`, or when it lies inside the folder Claude Code was started in and that folder holds one.

#### Scenario: Archive from a worktree whose verify passed
- **GIVEN** a kit project started at `app/`, a session in its worktree `app/.claude/worktrees/add-x`, and a passing `verify.md` only in the worktree's `openspec/changes/add-x/`
- **WHEN** the agent runs `openspec archive add-x` from the worktree
- **THEN** the archive goes ahead

#### Scenario: Archive from a worktree without verify
- **GIVEN** the same worktree, where `openspec/changes/add-x/` has no `verify.md`, while the main checkout's copy has a passing one
- **WHEN** the agent runs `openspec archive add-x` from the worktree
- **THEN** the command is blocked with the reason "run /kit:verify first"

#### Scenario: Worktree without its own kit stamp
- **GIVEN** a worktree that has `openspec/` but no `.claude/kit.json`, of a project started at a folder that has one
- **WHEN** the agent archives a change without a verify report from the worktree
- **THEN** the gate blocks it, as in the main checkout

#### Scenario: Session in the main checkout
- **WHEN** the session's current folder is the project folder itself, or a folder inside it
- **THEN** the gate reads that project, as today

#### Scenario: Archive aimed at the main checkout
- **GIVEN** a session in the worktree `app/.claude/worktrees/add-x`, whose `add-x` passed verify, and `app/openspec/changes/add-x` without a `verify.md`
- **WHEN** the agent moves `app/openspec/changes/add-x` into `app/openspec/changes/archive/` by its full path, or runs `cd app && openspec archive add-x`
- **THEN** the gate checks the copy in `app/` and blocks the command

### Requirement: Quoted text of a printing command isn't an archive
The archive gate SHALL treat `openspec archive <name>` and `openspec instructions archive` as an archive wherever `openspec` runs in a command segment, also behind a prefix (`npx -y`, `env`), a wrapper shell (`bash -c`, `pwsh -Command`) or a subshell. The quoted text of a command that only prints or stores text (`echo`, `printf`, `Write-Output`, `git`, `gh`) SHALL NOT count. Segments SHALL be split only at separators outside quotes, with PowerShell's own quoting in PowerShell.

#### Scenario: Words in a commit message
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `git commit -m "notes: run openspec archive add-x later"`
- **THEN** the gate lets the command through

#### Scenario: Separator inside quotes
- **WHEN** the agent runs `echo "done; openspec archive add-x"`
- **THEN** the gate lets the command through

#### Scenario: Real archive after another command
- **WHEN** the agent runs `git status && openspec archive add-x --yes`, or the quoted CLI path `"$(npm prefix -g)/openspec" archive --yes add-x`
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Archive through a wrapper
- **WHEN** the agent runs `npx -y openspec archive add-x`, `bash -c "openspec archive add-x"`, `true & openspec archive add-x` or `echo $(openspec archive add-x)`
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Backslash before a quote in PowerShell
- **GIVEN** the PowerShell tool, where a backslash doesn't escape a quote
- **WHEN** the agent runs `Get-ChildItem "openspec\changes\"; openspec archive add-x`
- **THEN** it is gated like any other archive of `add-x`

### Requirement: Scenario name outside test titles
When a scenario's name appears in a test file only outside test titles (the text given to a `test`, `it` or `describe` call), verify SHALL show the scenario as `maybe`, with that file, and keep it listed under ADVISORY. The summary line SHALL count it with the scenarios that have a test and say how many of those are `maybe`.

#### Scenario: Name only in a comment
- **GIVEN** a scenario "Escape", and a test file whose only mention of "escape" is the comment "escape hatch for old browsers"
- **WHEN** verify runs
- **THEN** the scenario is shown as `maybe` with that file, under advisory, and the summary line reads "1 scenario(s): 1 with a test (1 maybe), 0 checked by hand, 0 without a test"

#### Scenario: Test inside a comment
- **GIVEN** a scenario "Escape", and a test file whose only mention is the commented-out line `// it('escape closes the menu')`
- **WHEN** verify runs
- **THEN** the scenario is shown as `maybe`, not as tested

### Requirement: Test in a touched file preferred
When several test files have a title that names a scenario, verify SHALL show one that the change touched.

#### Scenario: Touched file preferred
- **GIVEN** two test files with a title containing "Review due", one of them changed by the change
- **WHEN** verify runs
- **THEN** the report shows the changed file as the scenario's test

## MODIFIED Requirements

### Requirement: Scenario-to-test check
For every change, verify SHALL list each scenario in the change's delta specs and match it to a test. A scenario counts as tested when a test title contains its name as whole words, or the agent records the test that checks it. Each scenario with no test SHALL be listed as ADVISORY, by capability and scenario name. Scenarios that can't be tested automatically (for example the wording of a message the agent writes) MAY be recorded as checked by hand, with a note.

#### Scenario: Untested scenario
- **GIVEN** the change's delta spec has scenarios "Review due" and "Not due", and only "Review due" has a test
- **WHEN** verify runs
- **THEN** the report lists "tool-review: Not due" as a scenario without a test, under advisory

#### Scenario: Checked by hand
- **WHEN** the agent records a scenario as checked by hand, with a note
- **THEN** the report shows it as checked by hand with the note, not as missing

#### Scenario: Part of a longer word
- **GIVEN** a scenario "Cancel", and a test titled "cancellation fee is shown"
- **WHEN** verify runs
- **THEN** that test does not count for the scenario

#### Scenario: Title of a table test
- **GIVEN** a scenario "Cancel", and the only test is `describe.each(table)('Cancel: closes the dialog', ...)`
- **WHEN** verify runs
- **THEN** the scenario counts as tested by that file

#### Scenario: Quote in a title
- **GIVEN** a scenario "User's cart", and a test `test('user\'s cart is kept', ...)`
- **WHEN** verify runs
- **THEN** the scenario counts as tested by that file
