## ADDED Requirements

### Requirement: Archive gate covers moving the folder
The archive gate SHALL treat moving a change folder from `openspec/changes/<name>` into `openspec/changes/archive/` (a Bash `mv`, or a PowerShell `Move-Item`) as archiving that change, with the same rules as `openspec archive`. A move of anything else SHALL be let through.

#### Scenario: Archive skill moves the folder
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x`, by relative or absolute paths, or the PowerShell `Move-Item` of the same folder
- **THEN** the command is blocked with the reason "run /kit:verify first"; after a passing verify, the same move goes through

#### Scenario: Other moves
- **WHEN** the agent moves a file out of a change, renames one change folder to another, moves folders inside `archive/`, or runs `git mv` on other files
- **THEN** the gate lets the command through

## MODIFIED Requirements

### Requirement: Review owners
The registry SHALL make `/kit:verify` the owner of the `verify` phase and the built-in `/code-review` the owner of the `review` phase. The routing rules SHALL say to run `/kit:verify` before `/openspec-archive-change`, and the next-step suggestion SHALL suggest `/kit:verify` when all of a change's tasks are done and it has no passing report.

#### Scenario: Next step after tasks
- **WHEN** all tasks of the active change are done and it has no `verify.md`
- **THEN** the suggestion is `/kit:verify`, then `/openspec-archive-change`
