## ADDED Requirements

### Requirement: Project paths left out of the code fingerprint
A project SHALL be able to list paths in `.claude/kit.json` under `verify.not_code` that the archive gate's code fingerprint leaves out, next to the kit's own list. Each entry is a folder, a file or a pattern. An entry that could reach outside the project or act as a git option SHALL be ignored, and the verify run SHALL name it.

#### Scenario: Project's own records after verify
- **GIVEN** `.claude/kit.json` has `"verify": { "not_code": ["evals/*/runs"] }`, and a change whose verify report passed
- **WHEN** an eval run writes `evals/design-system/runs/2026-12-23-default.json`, committed or not, and the agent runs the archive
- **THEN** the archive is allowed, and a change to `evals/design-system/cases.yaml` still blocks it

#### Scenario: Bad entry in the setting
- **GIVEN** `verify.not_code` lists `../outside`, `-x` or `:(top)`
- **WHEN** verify runs
- **THEN** the entry is ignored, the run names it, and every other file still counts as code
