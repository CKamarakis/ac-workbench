# design-system Specification

## Purpose

Keeps one web-ui project's interface consistent: a DESIGN.md that lists every reusable component with its file, near-copies sorted by the user, and the answers kept so the agent reuses what exists.

## Requirements

### Requirement: First run writes or merges DESIGN.md
`/kit:design-system` SHALL run only in a web-ui project. With no DESIGN.md it SHALL start with `/impeccable document`. With a DESIGN.md it SHALL let Impeccable ask refresh, overwrite or merge, and SHALL recommend merge. It SHALL never change the project's app code.

#### Scenario: No DESIGN.md
- **GIVEN** a web-ui project with no DESIGN.md
- **WHEN** the user runs `/kit:design-system`
- **THEN** it runs `/impeccable document` and goes on to the component list

#### Scenario: DESIGN.md exists
- **GIVEN** a web-ui project with a DESIGN.md
- **WHEN** the user runs `/kit:design-system`
- **THEN** Impeccable's refresh, overwrite or merge question comes first, with merge marked as recommended

#### Scenario: Not a web-ui project
- **GIVEN** a project whose type isn't web-ui
- **WHEN** the user runs `/kit:design-system`
- **THEN** it says the skill is for web-ui projects and changes nothing

#### Scenario: Impeccable not installed
- **GIVEN** a web-ui project with no `.claude/skills/impeccable`
- **WHEN** the user runs `/kit:design-system`
- **THEN** it offers Impeccable's project-scope install, and on a no it stops and says the first run needs Impeccable

#### Scenario: No app code changed
- **GIVEN** a first run that found near-copies the user marked "same thing"
- **WHEN** the run ends
- **THEN** only DESIGN.md and the loose ends file have changed

### Requirement: Component list with files
The first run SHALL list the project's reusable components from its component folders. Each SHALL get an entry in DESIGN.md's Components section that starts with a one-line summary (what it's for and when to use it), names its file with a DESIGN.md reference in a code span (`` `@<path>` ``, relative to DESIGN.md's folder) and its variants, in at most 5 lines.

#### Scenario: Entry written
- **GIVEN** a component file `src/components/ui/button.tsx` exporting `Button`
- **WHEN** the first run writes the component list
- **THEN** the Components section has an entry for it whose lines include `` `@src/components/ui/button.tsx` ``

#### Scenario: Entry too long
- **GIVEN** a Components entry of 9 lines
- **WHEN** DESIGN.md is checked
- **THEN** the entry is reported as over 5 lines, by its heading

#### Scenario: Entry without a file
- **GIVEN** a Components entry with no `@` file reference
- **WHEN** DESIGN.md is checked
- **THEN** the entry is reported as naming no file

#### Scenario: File lines lost after a refresh
- **GIVEN** an Impeccable refresh rewrote DESIGN.md's Components section and 6 entries lost their `@` file lines
- **WHEN** the user runs `/kit:design-system`
- **THEN** it names the 6 entries and offers to put their file lines back from the component list

### Requirement: Near-copy shortlist from code signals
The kit SHALL build a shortlist of possible near-copies from signals in the code: shared prop names and their own arrow-key handling. Shared imports and a name alone SHALL NOT make two components a near-copy. Pairs listed under "Kept apart on purpose", and pairs already answered in an open design-system loose end, SHALL be left out. The agent SHALL judge the shortlist before showing it to the user.

#### Scenario: Shared props
- **GIVEN** two components that each take `value`, `onPick`, `label` and `withDefault`, in different folders
- **WHEN** the shortlist is built
- **THEN** they appear together as one group, with the shared props as the reason

#### Scenario: Name alone
- **GIVEN** `date-picker.tsx` and `tone-picker.tsx` sharing no props, imports or key handling
- **WHEN** the shortlist is built
- **THEN** they are not grouped

#### Scenario: Answered group not asked again
- **GIVEN** an open design-system loose end "Merge ColorGrid, TonePicker (`src/components/canvas/color-grid.tsx`, `src/components/plans/tone-picker.tsx`) into ColorGrid"
- **WHEN** the shortlist is built again
- **THEN** that pair is not in it

#### Scenario: Kept apart
- **GIVEN** DESIGN.md's "Kept apart on purpose" lists `color-picker.tsx` with `color-grid.tsx`
- **WHEN** the shortlist is built
- **THEN** that pair isn't in it

### Requirement: The user sorts near-copies in one batch
The near-copy groups SHALL be shown together, each with the components, what each does, where it's used, and a recommendation with its reason. The user SHALL answer every group in one batch with one of: same thing, variant, or different. The kit SHALL never decide a group on its own.

#### Scenario: Batch of groups
- **GIVEN** the shortlist holds 5 groups after the agent's judgement
- **WHEN** the first run reaches sorting
- **THEN** the user sees all 5 groups with a recommendation each, and answers them in one turn

#### Scenario: More than 10 groups
- **GIVEN** the shortlist holds 14 groups after the agent's judgement
- **WHEN** the first run reaches sorting
- **THEN** one message shows the 10 biggest groups, the user answers them in one reply, and the other 4 are named as left for the next run

#### Scenario: No groups
- **GIVEN** the shortlist is empty
- **WHEN** the first run reaches sorting
- **THEN** it says no near-copies were found and asks nothing

### Requirement: Answers are kept where they're used
A "same thing" or "variant" answer SHALL add one loose end per group naming the components and the one to keep or build on. A "different" answer SHALL add one line under DESIGN.md's last section, "Kept apart on purpose", with the files, the reason and the date, and later runs SHALL not ask about that group again.

#### Scenario: Merge to loose ends
- **GIVEN** the user answers "variant" for `tone-picker.tsx`, `project-style-picker.tsx` and `color-grid.tsx`
- **WHEN** the answers are written
- **THEN** one loose end names the three files and `color-grid.tsx` as the one to build on

#### Scenario: Kept apart line
- **GIVEN** the user answers "different" for the message strips, saying each says something different
- **WHEN** the answers are written
- **THEN** "Kept apart on purpose" gains one line naming their files, that reason and the date

### Requirement: Tidy step asks before each move
The first run SHALL offer to move product behaviour (timers, stages, wording) out of DESIGN.md only when a spec already holds it, and leave it otherwise. It SHALL offer each value the prose names that isn't a token as a new token, or, for a family of many shades, a pointer to its source file. Each move SHALL need the user's yes.

#### Scenario: Behaviour already in a spec
- **GIVEN** a DESIGN.md entry describing a notice's 10-minute and 1-minute stages, and a spec that holds both stages
- **WHEN** the tidy step runs
- **THEN** it offers to replace the stages with a pointer to that spec, and changes nothing without a yes

#### Scenario: Behaviour in no spec
- **GIVEN** a DESIGN.md entry describing behaviour that no spec holds
- **WHEN** the tidy step runs
- **THEN** the text stays in DESIGN.md

#### Scenario: Missing token
- **GIVEN** the prose names a `notice` colour that isn't in the frontmatter
- **WHEN** the tidy step runs
- **THEN** it offers `notice` as a new token with its value from the stylesheet

### Requirement: Stale file references
The kit SHALL report each DESIGN.md file reference whose file doesn't exist, by its entry. When the project has Google's DESIGN.md linter installed, the kit SHALL use its `broken-ref` findings and its errors, and ignore its `orphaned-tokens` and `missing-primary` warnings. Without the linter, the kit SHALL check the files itself.

#### Scenario: Deleted file
- **GIVEN** an entry with `` `@src/components/ui/gone-input.tsx` `` and no such file
- **WHEN** DESIGN.md is checked
- **THEN** that entry is reported as stale, with the missing path

#### Scenario: Linter noise ignored
- **GIVEN** the linter is installed and reports 31 `orphaned-tokens` warnings and no `broken-ref`
- **WHEN** DESIGN.md is checked
- **THEN** no stale reference and no token warning is reported
