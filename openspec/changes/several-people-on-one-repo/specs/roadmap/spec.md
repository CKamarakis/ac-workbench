## MODIFIED Requirements

### Requirement: Drift log merges cleanly
Each new drift entry SHALL be written as its own file in `roadmaps/drift/`, named by its date, a time and a short random part, holding the same row `drift-log.md` would hold. Rows already in `drift-log.md` SHALL stay there, and every reader SHALL read both as one log in date order. The helper SHALL keep `roadmaps/.gitattributes` with `drift-log.md merge=union` for the old file.

#### Scenario: Two branches add drift rows
- **WHEN** two branches each add a drift entry and are merged, locally or through a GitHub pull request
- **THEN** git keeps both entries without a conflict

#### Scenario: Old rows kept
- **GIVEN** a project whose `drift-log.md` holds 40 rows
- **WHEN** the kit adds a drift entry
- **THEN** `drift-log.md` is unchanged, the entry is a new file in `roadmaps/drift/`, and the report and check read all 41

## ADDED Requirements

### Requirement: Duplicate milestone ID after a merge
`roadmap.mjs check` SHALL name two milestone files with the same ID as a finding, with both titles. On the user's yes, `renumber --id <ID> --file <path>` SHALL give the milestone added later on the main branch the next free ID: its frontmatter, file name and `## Order` line change, and its Notes get `was <old ID>`. Nothing else SHALL change, and nothing SHALL be renumbered without the yes.

#### Scenario: Two branches add a milestone
- **GIVEN** Alice and Bob each add a milestone on their own branch from a main whose highest ID is `M31`, so both get `M32`
- **WHEN** both branches are merged and the user runs the check
- **THEN** the check names `M32` twice with both titles and offers to renumber the one added later

#### Scenario: Renumbered on a yes
- **GIVEN** the clash above, with Bob's milestone added later on main
- **WHEN** the user says yes
- **THEN** Bob's milestone is `M33` with a `was M32` note, in its file name, frontmatter and Order line, and Alice's stays `M32`

### Requirement: Adding a milestone leaves roadmap.md alone
`add` SHALL write only the new milestone's file, with its place as `after: <ID>` or `before: <ID>` in its frontmatter (`after` the last milestone when none is given), and SHALL NOT change `roadmap.md`. Every reader SHALL place a milestone that isn't in `## Order` by that field, and two placed at the same spot in ID order. `order` SHALL write the full list into `## Order` and remove every `after` and `before` field.

#### Scenario: Two people add a milestone
- **GIVEN** Alice and Bob each add a milestone after `M31` on their own branch
- **WHEN** both branches are merged
- **THEN** git reports no conflict, and the report lists `M31`, then both new milestones in ID order

#### Scenario: Reorder writes the full order
- **GIVEN** two milestones placed by `after: M31`
- **WHEN** the user reorders the roadmap
- **THEN** `## Order` lists every milestone and no milestone file keeps an `after` or `before` field

#### Scenario: Unknown place
- **GIVEN** a new milestone's file says `after: M99`, and no milestone `M99` exists
- **WHEN** the user runs the report or the check
- **THEN** the milestone is listed last, and the check names `M99` as unknown

#### Scenario: Two people reorder at once
- **GIVEN** Alice and Bob each reorder milestones differently on their own branch
- **WHEN** both branches are merged
- **THEN** git reports a conflict in `## Order`: two people chose different orders, and a person settles it
