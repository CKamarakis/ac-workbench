## MODIFIED Requirements

### Requirement: Archive gate covers moving the folder
The archive gate SHALL treat as archiving a change, with the same rules as `openspec archive`: the archive skill's first step (`openspec instructions archive` for that change, run before any main spec is synced), and moving its folder from `openspec/changes/<name>` into `openspec/changes/archive/` (Bash `mv`, `git mv` or PowerShell `Move-Item`, also after a `cd` or split over lines). A move of anything else SHALL be let through.

#### Scenario: Archive skill moves the folder
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x`, by relative or absolute paths, or the PowerShell `Move-Item` of the same folder
- **THEN** the command is blocked with the reason "run /kit:verify first"; after a passing verify, the same move goes through

#### Scenario: Archive skill stopped before syncing specs
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `openspec instructions archive --change "add-x" --json`
- **THEN** the command is blocked with the reason "run /kit:verify first", so no main spec is synced

#### Scenario: Move after a cd, or over several lines
- **WHEN** the agent runs `cd openspec/changes && mv add-x archive/2026-11-28-add-x`, `mv -t openspec/changes/archive openspec/changes/add-x`, or a move split over lines with `\` or a backtick
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Separate commands
- **WHEN** the agent runs `mv a.txt b.txt && ls openspec/changes/add-x openspec/changes/archive`
- **THEN** the gate lets the command through

#### Scenario: Other moves
- **WHEN** the agent moves a file out of a change, renames one change folder to another, moves folders inside `archive/`, or runs `git mv` on other files
- **THEN** the gate lets the command through

#### Scenario: Archive by git mv
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `git mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x`
- **THEN** it is gated like any other archive of `add-x`

### Requirement: Changed files without tests (advisory)
The verify step SHALL list source files changed by the change (against the commit the change started from, or the main branch) that have no matching test file by name, and that no test file changed in the same change names (an import or a path). This SHALL be advisory, and SHALL NOT require a coverage tool.

#### Scenario: New module without a test
- **WHEN** the change adds `src/lib/price.ts` and no `price.test.ts` or `price.spec.ts` exists or changed
- **THEN** the report lists `src/lib/price.ts` under advisory

#### Scenario: One changed test covers only what it names
- **GIVEN** a change that edits `src/x.test.ts`, which imports `./lib/other`
- **WHEN** the change also edits `src/lib/other.ts` and `src/lib/third.ts`, and neither has a test by name
- **THEN** the report lists `src/lib/third.ts` under advisory, and not `src/lib/other.ts`
