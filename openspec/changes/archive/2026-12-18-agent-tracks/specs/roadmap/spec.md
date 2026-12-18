## ADDED Requirements

### Requirement: Session track
The roadmap helper SHALL keep a per-worktree session track (a milestone ID or an open explore slug) in `<git-dir>/kit-track`, set with `track --set <ID>`, cleared with `track --clear`, and shown with `track`. A track is found from `--track`, then the remembered file, then a milestone whose `branches` or `changes` link names the current branch, then the only active milestone.

#### Scenario: Set and show the track
- **WHEN** the user runs `roadmap.mjs track --set M28` in a worktree
- **THEN** `roadmap.mjs track` in that worktree prints M28 and its source "remembered", and nothing under the project's tracked files changes

#### Scenario: Track from the branch
- **WHEN** no track is remembered and the current branch is listed in M21's `branches` link
- **THEN** the track is M21 with source "branch"

#### Scenario: Unknown milestone refused
- **WHEN** the user runs `track --set M99` and M99 is neither a milestone nor an open explore
- **THEN** it prints an error and remembers nothing

### Requirement: Off-track notes and a Now line per milestone
The helper SHALL add a dated off-track line with `note --id <ID> --text <t>` and set one `Now:` line with `now --id <ID> --text <t>`, both under the milestone's `## Notes`, changing no other file. The report SHALL list each open milestone's `Now:` line under Now.

#### Scenario: Off-track note
- **WHEN** an agent on M28 fixes an unrelated bug and runs `note --id M28 --text "fixed the login typo"`
- **THEN** M28's file gains `- <date> fixed the login typo` under Notes and roadmap.md is unchanged

#### Scenario: Now per track
- **WHEN** `now --id M28 --text "T2 under way"` runs
- **THEN** M28's file has one `Now: T2 under way` line and the report shows `M28: T2 under way` under Now

### Requirement: Drift log merges cleanly
The helper SHALL make sure `roadmaps/.gitattributes` holds `drift-log.md merge=union` whenever it creates the roadmap or appends to the drift log.

#### Scenario: Two branches add drift rows
- **WHEN** two branches each append a drift row and are merged
- **THEN** git keeps both rows without a conflict
