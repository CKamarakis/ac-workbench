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

### Requirement: Roadmap layout
A project's roadmap SHALL live in `<knowledge>/roadmaps/` as `roadmap.md`, one file per milestone under `milestones/`, a `done/` folder and the drift log (`drift/` and `drift-log.md`). Milestone IDs SHALL never be reused, and SHALL change only for a duplicate after a merge, on the user's yes. The order SHALL be kept in `roadmap.md`, separate from the IDs. A new milestone's place stays in its own file until the next reorder.

#### Scenario: Milestone file shape
- **GIVEN** a milestone "Acme proof" with ID `M12`
- **WHEN** it is written
- **THEN** `milestones/m12-acme-proof.md` has frontmatter `id: M12`, `title: Acme proof`, `status: planned`, a one-line goal and its task lines

#### Scenario: Reorder keeps IDs
- **GIVEN** the order `M12, M13`
- **WHEN** the user moves `M13` before `M12`
- **THEN** only the order list in `roadmap.md` changes (and any `after` or `before` field is removed), and both IDs and file names stay the same

#### Scenario: What roadmap.md holds
- **WHEN** `roadmap.md` is written
- **THEN** it holds the north star, principles, the milestone order as a list of IDs, Now, and Waiting on you

#### Scenario: What a milestone file holds
- **WHEN** a milestone is planned, active or paused
- **THEN** it has a file `milestones/<id>-<slug>.md` with frontmatter `id`, `title` and `status` (and an optional `checkpoint`, and `after` or `before` until the next reorder), a one-line goal, a task list, links to its notes, PRD and change, and at most one `Resume:` line under its Notes

#### Scenario: Task line shapes
- **WHEN** a task is written in a milestone file
- **THEN** it is a line `- [ ] T<n> <text>`, `- [x] T<n> <text>` or `- [x] T<n> <text> (done <YYYY-MM-DD>)`
- **AND** a dropped task is a line `- [-] T<n> <text> (dropped <YYYY-MM-DD>: <reason>)`

#### Scenario: Allowed statuses
- **WHEN** a milestone's status is set
- **THEN** it is one of `planned`, `active`, `paused`, `done`, `dropped`

#### Scenario: Finished milestones kept whole
- **WHEN** a milestone's status is `done` or `dropped`
- **THEN** its file goes in `done/`, kept whole

#### Scenario: Drift log entries
- **WHEN** a drift entry is recorded
- **THEN** a new file in `drift/` holds an entry with date, what, why, on-plan alternative, impact and decided by
- **AND** entries are only ever added

### Requirement: Roadmap skill writes only on a yes
`/kit:roadmap` SHALL create a roadmap, add a milestone, add tasks to it, start or pause one, finish or drop one, tick a task, add a drift entry, link notes, a PRD or a change, and update Now. Each write SHALL be shown first and applied only on the user's yes. Only the user SHALL change order or scope. After every write the skill SHALL run the check and show any broken finding with its fix.

#### Scenario: Create on a yes
- **GIVEN** a project with no roadmap
- **WHEN** the user runs `/kit:roadmap`
- **THEN** it offers to create `knowledge/roadmaps/` from the templates and writes nothing until the user says yes

#### Scenario: Add a milestone without notes
- **GIVEN** a roadmap
- **WHEN** the user names a goal that has no notes
- **THEN** after a yes, a milestone file with the next free ID, the title, status `planned` and a one-line goal is written and its place is written as `after` or `before` in that file, where the user says

#### Scenario: Add a milestone from notes
- **GIVEN** explored notes the user agrees are a goal
- **WHEN** the milestone is added
- **THEN** its file links to those notes

#### Scenario: Add a task
- **GIVEN** milestone `M1` with tasks `T1` and `T2`
- **WHEN** the user adds a task "Docs" and says yes
- **THEN** the file gains `- [ ] T3 Docs` after `T2`

#### Scenario: Finish a milestone
- **GIVEN** an active milestone with every task ticked
- **WHEN** the user confirms it is finished
- **THEN** its status becomes `done`, its file moves to `done/`, and the order keeps its ID

#### Scenario: Agent does not reorder
- **GIVEN** the agent thinks `M13` should come first
- **WHEN** it reports
- **THEN** it proposes the reorder with its reason and changes nothing without a yes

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

#### Scenario: Main merged into the branch before the push
- **GIVEN** Alice's `M32` is on main, and Bob merges main into his branch and pushes it to main with his own `M32`
- **WHEN** the user says yes to renumbering
- **THEN** Bob's milestone gets the next free ID and Alice's keeps `M32`

#### Scenario: Finished before the renumber
- **GIVEN** the clash above, and Alice's `M32` is finished and moved to `done/` before anyone renumbers
- **WHEN** the user says yes to renumbering
- **THEN** Bob's milestone still gets the next free ID: a move to `done/` is not an arrival

#### Scenario: Other milestones still name the old ID
- **GIVEN** Carol's milestone has `after: M32`
- **WHEN** Bob's `M32` is renumbered
- **THEN** the result names Carol's file with its `after: M32`, and changes nothing in it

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
