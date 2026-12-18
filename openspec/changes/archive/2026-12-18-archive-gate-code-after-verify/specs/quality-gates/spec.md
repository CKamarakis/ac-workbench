## ADDED Requirements

### Requirement: Archive gate notices code changed after verify
A verify run SHALL save a fingerprint of the project's code: its tracked and new files, without the plan, notes and tool settings (`openspec/`, the knowledge folder, `.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md`, `DESIGN.md`). The archive gate SHALL allow a passing report only while the code still matches it, committed or not, and otherwise block and name up to five changed files. A report without a fingerprint SHALL pass.

#### Scenario: Code edited after verify
- **GIVEN** a change whose verify report passed
- **WHEN** a source file is changed or added after it, committed or not, and the agent runs the archive
- **THEN** the archive is blocked with "code changed after /kit:verify", the file's name, and the advice to re-run `/kit:verify`

#### Scenario: Plan, notes and report edits after verify
- **GIVEN** a change whose verify report passed
- **WHEN** only those left-out files changed since, such as the verify report itself, a task tick, a note, the kit's settings or the UI review's design files, committed or not
- **THEN** the archive is allowed

#### Scenario: Verified before the code was committed
- **GIVEN** a change verified while its code was not committed yet
- **WHEN** the code and the report are committed, together or not, and the agent runs the archive
- **THEN** the archive is allowed

#### Scenario: Re-run clears it
- **GIVEN** an archive blocked because code changed after verify
- **WHEN** `/kit:verify` runs again and passes
- **THEN** the archive is allowed

#### Scenario: Kit project in a subfolder of a bigger repository
- **GIVEN** a kit project in a subfolder of a git repository, verified
- **WHEN** files outside that subfolder change and the agent runs the archive
- **THEN** the archive is allowed, and a change to the project's own code still blocks it

#### Scenario: Report from before this check
- **GIVEN** a passing report saved by a kit version without the fingerprint
- **WHEN** code changed after it and the agent runs the archive
- **THEN** the archive is allowed, as before
