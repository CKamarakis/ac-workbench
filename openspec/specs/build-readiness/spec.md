# build-readiness Specification

## Purpose
Catches the decisions a change still needs before the build starts, asks the user to make them in one batch, and keeps a per-change record of every decision until it is settled.

## Requirements

### Requirement: Readiness check
The readiness check SHALL run for one OpenSpec change whose planning artifacts are complete and list its gaps, differences, points to confirm and new tools, each with where it was found. It SHALL NOT edit the change's artifacts unless the user picks an answer for that item.

#### Scenario: Missing error case
- **GIVEN** a change whose spec covers uploading an image but has no scenario for a failed upload
- **WHEN** the user runs the readiness check
- **THEN** a gap item names the requirement and asks what the user sees when an upload fails

#### Scenario: PRD and spec disagree
- **GIVEN** the PRD says boards hold up to 5,000 items and the spec says 1,000
- **WHEN** the readiness check runs
- **THEN** a difference item quotes both, with their file paths

#### Scenario: Planning not complete
- **GIVEN** a change with a proposal but no tasks
- **WHEN** the user runs the readiness check
- **THEN** it says planning isn't complete, names the next artifact, and checks nothing

#### Scenario: What the check reads
- **WHEN** the readiness check runs
- **THEN** it reads the change's proposal, specs, design and tasks, and the PRD the proposal links to, if any

#### Scenario: Behavior with no scenario
- **WHEN** a behavior has no scenario (empty, error, loading, permission and limit cases, UI states and copy, data shape)
- **THEN** the readiness check lists it as a gap

#### Scenario: Vague wording
- **WHEN** the wording is vague or unfinished (`TBD`, `TODO`, "etc.", "fast", "nice", question marks in requirements)
- **THEN** the readiness check lists it as a gap

#### Scenario: Differences listed
- **WHEN** the PRD, the specs and the design disagree somewhere
- **THEN** the readiness check lists that place as a difference

#### Scenario: Points to confirm listed
- **WHEN** a key assumption or a high-impact behavior looks decided but the user should check it
- **THEN** the readiness check lists it as a point to confirm

#### Scenario: New tools listed
- **WHEN** the change plans to add a dependency
- **THEN** the readiness check lists it as a new tool, as described in "New-tool check"

#### Scenario: Each item says where it was found
- **WHEN** the readiness check lists any item
- **THEN** the item says where it was found
- **AND** the change's artifacts stay unedited for that item until the user picks an answer

### Requirement: Decisions asked in one batch
The readiness check SHALL ask all its items together as one batch of questions, not one at a time during the build. When the user picks an answer, the agent SHALL write it into the change, and when the user picks "Later", nothing in the change SHALL be edited for that item.

#### Scenario: Answer written into the spec
- **GIVEN** a gap item about failed uploads, with the recommended option "Show a broken-image tile"
- **WHEN** the user picks that option
- **THEN** the spec gains a scenario for a failed upload showing a broken-image tile, and the item is recorded as decided

#### Scenario: Deferred
- **WHEN** the user picks "Later" for an item
- **THEN** the item is recorded as open with today's date, and no artifact changes

#### Scenario: Items shown first
- **WHEN** the readiness check has items
- **THEN** it shows them before anything else, with their count

#### Scenario: Options for each item
- **WHEN** an item is offered
- **THEN** it is a question with two to four options, one marked as recommended
- **AND** "Later" is always one of the choices

#### Scenario: Behavior answer
- **WHEN** the user's answer is a behavior
- **THEN** the agent writes it into the change as a spec scenario

#### Scenario: Decision answer
- **WHEN** the user's answer is a decision
- **THEN** the agent writes it into `design.md` with its reason

### Requirement: Readiness never blocks
The readiness check SHALL only warn. It SHALL end by saying the build can go ahead, and how many decisions are still open. No kit hook or skill SHALL stop `/openspec-apply-change` because of the readiness check or open decisions.

#### Scenario: Open items at apply
- **GIVEN** a change with two open decisions
- **WHEN** the user runs `/openspec-apply-change`
- **THEN** the apply runs

### Requirement: Decision record
Each change SHALL have at most one decision record, `decisions.md` in the change folder, created on first use, and its entries SHALL be added and updated only through the kit's script, never by hand. `later` SHALL count as open everywhere open decisions are counted.

#### Scenario: Record created
- **GIVEN** a change with no `decisions.md`
- **WHEN** the readiness check records its first item
- **THEN** `decisions.md` exists in the change folder with that item as `open`

#### Scenario: Decided later
- **GIVEN** an item recorded as `later` on 2026-10-12
- **WHEN** the user answers it on 2026-10-14
- **THEN** the item is `decided`, with the answer, where it was written, and both dates

#### Scenario: What an entry holds
- **WHEN** an entry is written to `decisions.md`
- **THEN** it has an id and a kind: `gap`, `difference`, `confirm`, `new-tool`, `unplanned-tool`, `behavior`, or `decision`
- **AND** it has the question or finding, and where it came from
- **AND** it has the options and the recommended one, when there are options
- **AND** it has a status: `open`, `decided` or `later`
- **AND** once decided, it has the answer and where it was written
- **AND** it has the date of each change of status

#### Scenario: Later counted as open
- **GIVEN** a change with one item `open` and one item `later`
- **WHEN** the kit counts its open decisions
- **THEN** the count is 2

### Requirement: New-tool check
For each tool the change plans to add, the readiness check SHALL say whether an existing dependency already covers the same purpose, and SHALL offer to reuse it (recommended when one exists) or to add the new one. A tool kept as new SHALL have its reason written into `design.md`.

#### Scenario: Overlapping tool
- **GIVEN** the project already depends on `@dnd-kit/core`
- **WHEN** a change's design plans to add another drag-and-drop library
- **THEN** a `new-tool` item names `@dnd-kit/core` and recommends reusing it

#### Scenario: Truly new tool
- **WHEN** the user keeps a planned tool that nothing existing covers
- **THEN** `design.md` records why it is added, and the item is decided

#### Scenario: Purpose found in the inventory
- **GIVEN** `tools.md` lists TipTap under "Rich text" for Stickies
- **WHEN** a change's design plans to add another rich-text editor
- **THEN** the `new-tool` item names TipTap, says the inventory already has it for rich text, and recommends reusing it

#### Scenario: What the tool check compares
- **WHEN** the readiness check looks at the change's design and tasks for the tools it plans to add
- **THEN** it compares them with the project's `package.json` dependencies and devDependencies
- **AND** when the project has a tools inventory (`knowledge/docs/tools.md`), it also compares them with the inventory, using the inventory's stated purposes

#### Scenario: No package.json
- **GIVEN** a project without `package.json`
- **WHEN** the readiness check runs
- **THEN** it gives a one-line note that the tool check was skipped

### Requirement: Open decisions resurface
While a change has open decisions, the next-step suggestion, the verify report and the archive step SHALL each mention how many are open and the date of the oldest one. None of them SHALL block on it.

#### Scenario: Reminder at verify
- **GIVEN** a change with one item marked `later` on 2026-10-12
- **WHEN** the user runs `/kit:verify`
- **THEN** the report lists "1 decision still open since 2026-10-12" as advisory, and the result is unaffected

### Requirement: Decisions after archive
A decision left `open` or `later` when its change is archived SHALL stay in the archived change's decision record, SHALL be counted in one line of the next-step suggestion (never blocking), and SHALL still be decidable: the decision record commands SHALL accept the archived change by its change name and find it under the archive. Deciding it SHALL record the answer and date as for an active change.

#### Scenario: Deciding a Later item after archive
- **GIVEN** change `acme-canvas` was archived with item D2 marked `later`
- **WHEN** the user decides D2 with the answer "keep full undo history"
- **THEN** the archived change's decision record shows D2 decided with that answer and today's date, and the docs page no longer lists it as undecided

#### Scenario: Reminder in /kit:next
- **GIVEN** two items left `later` in archived changes and no docs page
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion carries the line "2 decisions still open in archived changes", and the suggested step is unchanged

### Requirement: Safeguards picked per change
The readiness check SHALL rate the change on three dimensions (reach, undo and safety), each low, medium or high, with the reason for each rating. The user SHALL be able to accept the recommended safeguards or change any part of them. The choice and the ratings with their reasons SHALL be written into a `## Safeguards` section of `design.md`. When the change has no `design.md` yet, the check SHALL say to write the design first and SHALL NOT create one.

#### Scenario: Low-risk change
- **GIVEN** the design changes one skill's text and its one spec, and no shared module
- **WHEN** the readiness check runs
- **THEN** reach, undo and safety are low, each with its reason, and the recommendation is the current flow plus the scenario-to-test check

#### Scenario: Shared module
- **GIVEN** the tasks change a module that three other scripts import
- **WHEN** the readiness check runs
- **THEN** reach is medium with that reason, and the recommendation adds a worktree and the review against the spec

#### Scenario: Keyword alone
- **GIVEN** the proposal mentions "session start" but nothing touches sessions or permissions
- **WHEN** the readiness check runs
- **THEN** safety stays low

#### Scenario: User changes the recommendation
- **GIVEN** the recommendation includes a worktree
- **WHEN** I choose to build in the branch instead
- **THEN** `design.md`'s Safeguards section records the ratings, the recommendation and my choice

#### Scenario: No design yet
- **GIVEN** the change has no `design.md`
- **WHEN** the safeguards are recorded
- **THEN** I'm told to write the design first, and no `design.md` is created

#### Scenario: Plan doesn't say
- **GIVEN** the design names a module but not who uses it
- **WHEN** the readiness check rates reach
- **THEN** it reads which files import that module, and the reason says so

### Requirement: Web-ui project
The kit SHALL treat a project as web-ui when its `.claude/kit.json` has `project_type: web-ui`, and a type in `kit.json` SHALL always win over files. Only when `kit.json` names no type SHALL files decide. The same rule SHALL decide the `shape` offer, the `ui-review` safeguard and the UI gap check.

#### Scenario: Type in kit.json
- **GIVEN** `.claude/kit.json` says `project_type: web-ui`
- **WHEN** the kit checks the project
- **THEN** it is web-ui

#### Scenario: Impeccable installed, no type
- **GIVEN** there's no `.claude/kit.json` type, and `.claude/skills/impeccable` exists
- **WHEN** the kit checks the project
- **THEN** it is web-ui, and the reason names Impeccable

#### Scenario: Explicit type wins
- **GIVEN** `.claude/kit.json` says `project_type: cli`, and a `vite.config.ts` exists
- **WHEN** the kit checks the project
- **THEN** it is not web-ui, and the reason names the type

#### Scenario: Neither
- **WHEN** the project has no type in `kit.json`, no Impeccable and no web app config file
- **THEN** it is not web-ui

#### Scenario: Any other type
- **GIVEN** `.claude/kit.json` names a type other than `web-ui`, for example `cli` or `none`
- **WHEN** the kit checks the project
- **THEN** it is not web-ui, whatever files exist

#### Scenario: No kit.json
- **GIVEN** there is no `.claude/kit.json`
- **WHEN** the kit checks the project
- **THEN** files decide, the same as when `kit.json` names no type

#### Scenario: Web app config file, no type
- **GIVEN** there's no `.claude/kit.json` type, and a web app's config file sits at the root (the same list `/kit:start` uses: `next`, `vite`, `astro`, `svelte`, `nuxt`)
- **WHEN** the kit checks the project
- **THEN** it is web-ui

#### Scenario: Same rule everywhere
- **WHEN** the kit decides the `shape` offer, the `ui-review` safeguard or the UI gap check
- **THEN** it uses this same web-ui rule

### Requirement: UI review safeguard
In a web-ui project, the readiness check SHALL recommend the `ui-review` safeguard when the change's `design.md` or `tasks.md` names UI files (pages, components, styles, or code that generates pages users see), with the files as the reason. A word in the text (for example "button" or "screen") SHALL NOT add it on its own. The user SHALL be able to drop it like any other safeguard, and the choice SHALL be written into the Safeguards section.

#### Scenario: UI files named
- **GIVEN** a web-ui project, and `tasks.md` names `src/app/board/page.tsx` and `src/components/Sticky.tsx`
- **WHEN** the readiness check runs
- **THEN** `ui-review` is recommended, and the reason names those files

#### Scenario: Generated page
- **GIVEN** a web-ui project, and `tasks.md` changes the script that generates the docs page's HTML and CSS
- **WHEN** the readiness check runs
- **THEN** `ui-review` is recommended, and the reason names the generator

#### Scenario: Word alone
- **GIVEN** a web-ui project, and the proposal says "the button label" but the plan only changes a script
- **WHEN** the readiness check runs
- **THEN** `ui-review` is not recommended

#### Scenario: Not web-ui
- **GIVEN** a project that isn't web-ui, and the plan names a page file
- **WHEN** the readiness check runs
- **THEN** `ui-review` is not recommended

### Requirement: UI states and copy in the gap check
In a web-ui project, the readiness check's gap list SHALL also cover, for each screen the change touches, the empty, loading, error, permission and overflow states and unclear copy (labels, error messages), each as a gap only when the specs don't already cover it.

#### Scenario: Missing empty state
- **GIVEN** a web-ui change that adds a board screen, and no scenario says what an empty board shows
- **WHEN** the readiness check runs
- **THEN** the empty board is listed as a gap

### Requirement: Worktree needs a committed plan
When the chosen safeguards include a worktree and the change's planning files have uncommitted changes, the readiness close SHALL say that a worktree starts from the last commit and won't see them. It SHALL offer to commit the planning files, and commit only on a yes. With everything committed, or without a worktree, it SHALL say nothing about it.

#### Scenario: Worktree with an uncommitted plan
- **GIVEN** the safeguards include a worktree
- **WHEN** `openspec/changes/<name>/` has uncommitted files at the close
- **THEN** the close says the worktree won't see them and offers to commit them

#### Scenario: Plan committed
- **WHEN** the safeguards include a worktree and the change folder has no uncommitted files
- **THEN** the close says nothing about committing

### Requirement: Reuse first for UI changes
In a web-ui project, when the change's `design.md` or `tasks.md` names UI files, the readiness check SHALL show the components and tokens from DESIGN.md that fit the change, found through Impeccable's `design-lookup`, and any near-copy the planned files would create. A word in the text SHALL NOT trigger it on its own. Changes with no UI files SHALL see nothing about it.

#### Scenario: UI change with a DESIGN.md
- **GIVEN** a web-ui project whose DESIGN.md lists a colour choice entry with its file, and a change whose `tasks.md` names `src/components/plans/label-colour.tsx` for picking a colour
- **WHEN** the readiness check runs
- **THEN** it shows the colour choice entry and its file as the component to reuse

#### Scenario: No UI files
- **GIVEN** a web-ui project and a change whose plan only names `scripts/migrate.mjs`
- **WHEN** the readiness check runs
- **THEN** nothing about reuse or the design system is shown

### Requirement: Planned merges not recommended
A component that an open design-system loose end plans to merge into another SHALL NOT be recommended as it is by the reuse list: the readiness check SHALL name the loose end and recommend the component it merges into.

#### Scenario: Component due to merge
- **GIVEN** an open design-system loose end "Merge ColorGrid, TonePicker (`src/components/canvas/color-grid.tsx`, `src/components/plans/tone-picker.tsx`) into ColorGrid", and a change that would reuse `TonePicker`
- **WHEN** the readiness check builds the reuse list
- **THEN** it names the loose end and recommends `ColorGrid`, not `TonePicker` as it is

### Requirement: Reuse answers recorded in design.md
The user's reuse answers SHALL be written to a "Reuse" section in the change's `design.md`, one line per component the change will use or extend, so the build follows them. A near-copy the user accepts on purpose SHALL be recorded there with its reason.

#### Scenario: Answers written
- **GIVEN** the user confirms the change will use the colour choice component
- **WHEN** the readiness check ends
- **THEN** `design.md` has a Reuse section naming that component's file

#### Scenario: Near-copy accepted
- **GIVEN** the user keeps a new component that looks like an existing one, saying it does a different job
- **WHEN** the readiness check ends
- **THEN** the Reuse section names both and the user's reason

### Requirement: First run offered once
When a UI change triggers reuse first and the project has no DESIGN.md, or its Components entries name no files, the readiness check SHALL offer `/kit:design-system` once for that change. On a no it SHALL go on without the reuse list and SHALL not offer again for that change.

#### Scenario: No DESIGN.md
- **GIVEN** a web-ui project with no DESIGN.md and a change naming UI files
- **WHEN** the readiness check runs
- **THEN** it offers `/kit:design-system` once

#### Scenario: Declined
- **GIVEN** the user said no to the first run for this change
- **WHEN** the readiness check runs again for it
- **THEN** it doesn't offer it again

### Requirement: Strict validation on every readiness check
The readiness check SHALL run `openspec validate <change> --strict` every time, also when it edited nothing, and fix what it reports, including a requirement over OpenSpec's length limit (examples moved into scenarios, or the requirement split into ones that each state one behaviour).

#### Scenario: Long requirement and no edits
- **GIVEN** a change with one requirement over 500 characters and no gaps to answer
- **WHEN** the readiness check runs
- **THEN** validation reports the long requirement and the check splits it before saying the change is ready

### Requirement: Reach rating
Reach SHALL rate what depends on what the change touches. Low: one spec, and no file that other files import changes. Medium: two or more specs, or a shared module changes. High: a contract others rely on changes (command flags or output, file formats, skill names, hook behaviour). The check SHALL read the files the plan names only when the plan doesn't say who depends on them.

#### Scenario: Command flags change
- **GIVEN** the tasks remove a flag from a script that a skill calls
- **WHEN** the readiness check rates reach
- **THEN** reach is high, and the reason names the flag

### Requirement: Undo and safety ratings
Undo SHALL be low when reverting the commits undoes the change fully, and high when it writes outside the repository (data, state, installed configuration, deleted user files, migrations). Safety SHALL be low, unless the change touches secrets, permissions, blocking hooks, user data or network writes, which is high.

#### Scenario: Migration
- **GIVEN** the tasks add a database migration
- **WHEN** the readiness check rates undo
- **THEN** undo is high, because reverting the commits doesn't undo the data change

### Requirement: Ratings come from the plan
The ratings SHALL come from `design.md` and `tasks.md`. A word in the text (for example "payments" or "session") SHALL NOT change a rating on its own. The cut-offs are defaults, to be calibrated on real changes.

#### Scenario: Payments named in passing
- **GIVEN** the proposal says "unlike payments, this needs no review" and nothing touches payments
- **WHEN** the readiness check rates safety
- **THEN** safety stays low

### Requirement: Safeguards recommended from the ratings
The check SHALL recommend: all low, the current flow plus the scenario-to-test check. Any medium, also a worktree and a review against the spec at verify. Any high, also edge-case probes, medium security findings blocking, the user's OK before merge and the spec review after each task group, stating why. The number of task groups SHALL NOT add that review. The user MAY choose it for any change. It SHALL NOT offer subagent builds.

#### Scenario: High rating
- **GIVEN** safety is rated high
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation adds edge-case probes, medium security findings blocking, the user's OK before merge and the spec review after each task group

#### Scenario: Many task groups
- **GIVEN** all ratings are low or medium, and `tasks.md` has 6 task groups
- **WHEN** the readiness check recommends safeguards
- **THEN** the recommendation doesn't include the spec review after each task group

#### Scenario: Group review chosen by hand
- **GIVEN** all ratings are low, and the user asks for the spec review after each task group
- **WHEN** the safeguards are written
- **THEN** the design lists it as chosen, and not as recommended

#### Scenario: Subagents not offered
- **GIVEN** the tasks are independent and long
- **WHEN** the readiness check recommends safeguards
- **THEN** it doesn't offer a subagent build or Superpowers

### Requirement: New components named at ready
When reuse first runs for a UI change, the readiness check SHALL also name the new components the change will add that look reusable (a building block another screen would reach for), and ask the user to confirm each one in the same batch as the other decisions. Confirmed components SHALL be recorded in the change's Reuse section as to be registered. A component the user calls a one-off SHALL be recorded as local.

#### Scenario: New component confirmed
- **GIVEN** a web-ui change whose tasks add `src/components/ui/segmented-control.tsx`, and DESIGN.md has no entry for it
- **WHEN** the readiness check runs reuse first
- **THEN** it names the segmented control as a new reusable component, and on the user's yes the Reuse section records it as to be registered

#### Scenario: One-off screen part
- **GIVEN** the user says the new component is only for one screen
- **WHEN** the readiness check ends
- **THEN** the Reuse section records it as local, and nothing asks to register it later

#### Scenario: No new components
- **GIVEN** a UI change that only uses existing components
- **WHEN** the readiness check runs reuse first
- **THEN** no new-component question is asked
