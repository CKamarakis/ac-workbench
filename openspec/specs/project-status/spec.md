# project-status Specification

## Purpose
Shows the user, in plain words, what a project is, what's built, what's under way and which item to pick up next, read fresh from the sources that own each fact, so they can get back into a project after time away.

## Requirements

### Requirement: Status report sections
The status skill SHALL show an overview block, then one table with the sections Now, Next, We said we'd do, Loose ends and After, in that order. Each row SHALL have the columns Item, Left, Status and Source. Items SHALL be named by their title in plain words; IDs and branch names SHALL appear only in the Source column. Each section SHALL show at most 5 rows and a "+N more" line when there are more.

#### Scenario: Project with a roadmap
- **GIVEN** a roadmap whose current milestone is M12a "Kit workflow" with T2 and T3 open, and the next milestone is M12 "Acme proof"
- **WHEN** the user runs `/kit:status`
- **THEN** Now shows "Kit workflow" with Left listing T2 and T3 and Source linking the milestone file
- **AND** Next shows "Acme proof", in roadmap order

#### Scenario: Change named in plain words
- **GIVEN** an active change `kit-status` whose proposal links PRD "Kit status", and an active change `task-board` with no PRD link
- **WHEN** the user runs `/kit:status`
- **THEN** Now names them "Kit status" and "task board", with the change folders only in Source

#### Scenario: Long section
- **GIVEN** 8 decisions waiting on the user
- **WHEN** the user runs `/kit:status`
- **THEN** We said we'd do shows 5 rows and "+3 more"

### Requirement: Overview block
The status skill SHALL open with what the project is, from `PRODUCT.md`, `docs/project-context.md` or `README.md` (the first that exists and describes the project, in that order; a context doc that is still the blank template doesn't count), and what's built, from the project's OpenSpec main specs and archived changes only. When none of those files exist, the overview SHALL say which were not found and name the command that fills the gap.

#### Scenario: Built from specs
- **GIVEN** a project with main specs `roadmap` and `harness-review`, and a PRD marked `Shipped` whose change is not archived
- **WHEN** the user runs `/kit:status`
- **THEN** "Built" lists `roadmap` and `harness-review`, and does not list the PRD

#### Scenario: Many capabilities built
- **GIVEN** a project with 15 main specs
- **WHEN** the user runs `/kit:status`
- **THEN** "Built" shows the count (15) and the 5 most recently archived capabilities by name, not all 15

#### Scenario: No project description
- **GIVEN** a project with no `PRODUCT.md`, no `docs/project-context.md` and no `README.md`
- **WHEN** the user runs `/kit:status`
- **THEN** the overview says none was found and suggests `/kit:start`

### Requirement: Facts from their owners
Each section SHALL be filled from the source that owns its facts, and every row SHALL name its source. The skill SHALL use only the facts the script reports and SHALL NOT add items, counts or states of its own.

#### Scenario: Waiting items with sources
- **GIVEN** a roadmap decision waiting on the user and a Draft PRD `sidebar` with 2 open questions
- **WHEN** the user runs `/kit:status`
- **THEN** We said we'd do lists both, with `drift-log`/`roadmap.md` and `prds/sidebar.md` as their sources

#### Scenario: Milestone and its change in Now
- **GIVEN** the current milestone M12a "Kit workflow" links the active change `kit-status`
- **WHEN** the user runs `/kit:status`
- **THEN** Now shows two rows: "Kit workflow" with its open milestone tasks, and the `kit-status` change with its open change tasks, each with its own Source

#### Scenario: Items left for later, with their owner command
- **GIVEN** a decision left for later in an archived change's `decisions.md`, and a PRD question put off for later
- **WHEN** the user runs `/kit:status`
- **THEN** We said we'd do lists both, each with its source and the command that answers it (`/kit:ready` for the change decision, `/kit:prd` for the PRD question)

#### Scenario: Change with every task done
- **GIVEN** an active change whose 14 tasks are all checked
- **WHEN** the user runs `/kit:status`
- **THEN** its Now row says "0 of 14 tasks open" with the status "tasks done: verify, then archive"

#### Scenario: Loose ends shown by importance and blockers
- **GIVEN** open loose ends: `L1` important `check`, `L2` `friction` blocking the current milestone M12a, `L3` and `L4` `idea`, `L5` `accepted`
- **WHEN** the user runs `/kit:status`
- **THEN** Loose ends shows `L1` and `L2` as rows (each with its source and `/kit:loose-ends`), then one line "2 idea"
- **AND** `L5` does not appear

#### Scenario: No backlog yet
- **WHEN** the project has no loose ends file (the backlog the first version of status waited for)
- **THEN** Loose ends shows one line saying there are none yet, and `/kit:loose-ends` adds them

#### Scenario: Explore under way
- **GIVEN** the explore record `kit-status` with 2 open questions, and no active change
- **WHEN** the user runs `/kit:status`
- **THEN** Now shows "Kit status" with Left listing the 2 questions, status "exploring", and its record as Source
- **AND** the handoff names it as the item under way

#### Scenario: Unused notes as one line
- **GIVEN** no roadmap, one Ready PRD and 5 notes
- **WHEN** the user runs `/kit:status`
- **THEN** Next shows the Ready PRD as a row and one line "5 notes", with no suggestion to read them

#### Scenario: Where Now comes from
- **WHEN** Now is filled
- **THEN** it lists the active OpenSpec changes, with their tasks left and the last commit
- **AND** the open explore records (`exploring`, with their open questions, or `ready-for-prd`)
- **AND** when a roadmap exists, its tracks: every active milestone and each paused one with a done task or a resume note (see Tracks in Now)

#### Scenario: Where Next comes from
- **WHEN** Next is filled
- **THEN** it follows the roadmap order when a roadmap exists, and otherwise lists `Ready` PRDs with no change

#### Scenario: Notes are never rows
- **WHEN** the project has notes, with or without a roadmap
- **THEN** no note is a row, and one plain count line after Next gives how many notes there are, with no call to action

#### Scenario: Where We said we'd do comes from
- **WHEN** We said we'd do is filled
- **THEN** it lists the roadmap's Waiting on you, PRD open questions, open decisions in active changes, and open decisions in archived changes

#### Scenario: Where Loose ends comes from
- **WHEN** Loose ends is filled from the open items of the loose ends file
- **THEN** the rows are the items marked important and the ones blocking the current milestone or an active change, important first
- **AND** every other open item, except `accepted` ones, is counted in one line per kind

#### Scenario: Where After comes from
- **WHEN** After is filled
- **THEN** it lists the roadmap's remaining open milestones after Next

### Requirement: Status without a roadmap
When the project has no roadmap, status SHALL still show the overview, Now from active changes and Next from Ready PRDs, with the notes as one plain count line, and SHALL add one line saying `/kit:roadmap` can set the order. It SHALL NOT create a roadmap.

#### Scenario: Acme-like project
- **GIVEN** a project with `PRODUCT.md`, PRDs, notes, archived changes, no active change and no roadmap
- **WHEN** the user runs `/kit:status`
- **THEN** the overview and Built are filled, Now says nothing is under way, Next lists the Ready PRDs and one plain count line for the notes, and one line mentions `/kit:roadmap`
- **AND** no file is created

### Requirement: Several items under way
When more than one OpenSpec change is active, Now SHALL list every active change, each with its own Left and Source.

#### Scenario: Two changes on different agents
- **GIVEN** active changes `notes-search` and `task-board`
- **WHEN** the user runs `/kit:status`
- **THEN** Now lists both, each with its open tasks and its source folder

### Requirement: Mismatches shown, never resolved
When a copy disagrees with its owner, status SHALL show a "Doesn't match" list with each mismatch, the sources involved and the fix, and SHALL NOT choose one source over the other. When there are no mismatches, the list SHALL NOT appear.

#### Scenario: Now with nothing under way
- **GIVEN** the roadmap's current milestone M12a is active with T2 open, and no change is active and no branch is linked to it
- **WHEN** the user runs `/kit:status`
- **THEN** "Doesn't match" lists it, naming `roadmap.md` and OpenSpec, with the fix "propose a change for it, or update Now (`/kit:roadmap`)"

#### Scenario: PRD not marked Shipped
- **GIVEN** PRD `roadmap-structure` is `Building` and its change is archived
- **WHEN** the user runs `/kit:status`
- **THEN** "Doesn't match" lists it as a question, whether the PRD is done or continues in another change, with the fix `/kit:prd` (mark it Shipped, or link the next change, on the user's yes); it does not advise Shipped

#### Scenario: Everything agrees
- **WHEN** no copy disagrees with its owner
- **THEN** no "Doesn't match" list is shown

#### Scenario: Loose end blocks finished work
- **GIVEN** the open loose end `L4` blocks `M12`, and `M12` is done
- **WHEN** the user runs `/kit:status`
- **THEN** "Doesn't match" lists "L4 blocks M12, but M12 is done", naming `loose-ends.md` and the milestone file, with the fix "mark L4 done, drop it, or point it at what it blocks now (`/kit:loose-ends`)"

#### Scenario: Mismatches checked at least
- **WHEN** status looks for mismatches
- **THEN** it checks at least for a roadmap with an active milestone with open tasks while no OpenSpec change is active and no milestone branch exists
- **AND** a `Building` PRD whose change is archived
- **AND** the roadmap check's "Now may be stale" and unplanned-work findings
- **AND** an open loose end that blocks a milestone that is done or dropped, a change that is archived, or a loose end that is done or dropped

### Requirement: Status is read-only
Status SHALL NOT create, change or delete any file, and SHALL NOT keep its own record; every run SHALL compute the report fresh. When a source can't be read (OpenSpec or git missing), status SHALL say which source was skipped and still show the rest.

#### Scenario: Files unchanged
- **WHEN** the user runs `/kit:status` in a git project
- **THEN** `git status` shows the same output before and after

#### Scenario: OpenSpec missing
- **GIVEN** the OpenSpec CLI can't be found
- **WHEN** the user runs `/kit:status`
- **THEN** the report shows the sections it could fill from files and says OpenSpec was skipped, suggesting `/kit:setup`

### Requirement: Handoff to next
Status SHALL end with one line naming the item to work on and the command `/kit:next` to copy. With one item under way, that item is named; with several, the line lists them and says `/kit:next` will ask which one; with none, it names the first item in Next and says to start it. Status SHALL NOT work out the step inside the item, and SHALL NOT decide the order: with several candidates and no roadmap, it SHALL give order hints only (almost done, how long it has waited) and the user chooses.

#### Scenario: One item under way
- **GIVEN** the active change `kit-status`
- **WHEN** the user runs `/kit:status`
- **THEN** the last line names the status report item and says "run `/kit:next`"

#### Scenario: Nothing under way, no roadmap
- **GIVEN** two Ready PRDs and no roadmap
- **WHEN** the user runs `/kit:status`
- **THEN** both are listed under Next with their age, and the last line asks the user to pick one and run `/kit:next`

#### Scenario: Nothing under way and nothing queued
- **GIVEN** no active change, no roadmap, no Ready PRD and no notes without a PRD, and it isn't a new project (it has an archived change, a PRD or a note)
- **WHEN** the user runs `/kit:status`
- **THEN** the last line says nothing is under way or queued and suggests `/kit:capture` or `/kit:roadmap`

### Requirement: Blank context doc isn't the description
Status SHALL NOT describe the project from `docs/project-context.md` while it is still the kit's blank template; it SHALL use the next description file instead. When no file describes the project, it SHALL say "Project not described yet" and name `docs/project-context.md` as the place to fill.

#### Scenario: Blank doc and a README
- **GIVEN** a blank `docs/project-context.md` and a README that describes the app
- **WHEN** the user runs `/kit:status`
- **THEN** the project line comes from the README

#### Scenario: Nothing describes the project
- **GIVEN** a blank `docs/project-context.md` and no PRODUCT.md or README
- **WHEN** the user runs `/kit:status`
- **THEN** the project line says "Project not described yet" and names `docs/project-context.md`

### Requirement: First steps when the project is new
When nothing is under way or queued and the project has no notes, PRDs or changes, status SHALL end by offering two first steps: `/kit:capture` to save ideas and notes, or `/openspec-explore` to explore an idea the user already has.

#### Scenario: Empty project
- **GIVEN** a project the kit just set up, with nothing in it yet
- **WHEN** the user runs `/kit:status`
- **THEN** the last line offers `/kit:capture` and `/openspec-explore`, each with what it's for

### Requirement: Tracks in Now
When a roadmap exists, Now SHALL list every `active` milestone and every `paused` one that has a done task or a resume note, each as its own row with its status. Each such row SHALL show the number and text of its last done task, its next open task, and its resume note when it has one. A milestone listed in Now SHALL NOT also be listed in Next or After.

#### Scenario: One active, one paused
- **GIVEN** `M4` "Feature A" active with `T3` done and `T4` open, and `M1` "Feature B v1" paused with `T2` done, `T3` open and the note `Resume: scoring weights still open`
- **WHEN** the user runs `/kit:status`
- **THEN** Now shows a row for each, with last `T3 <text>` and next `T4 <text>` for `M4`, and last `T2 <text>`, next `T3 <text>` and the resume note for `M1`
- **AND** neither appears under Next or After

#### Scenario: Paused but never started
- **GIVEN** `M2` paused with no done task and no resume note
- **WHEN** the user runs `/kit:status`
- **THEN** `M2` is not in Now, and shows under Next or After in roadmap order

### Requirement: Pending checkpoint in status
When a milestone's checkpoint is reached and not yet answered, its Now row SHALL say so in its status, and the handoff line SHALL name `/kit:roadmap` to choose: continue or switch. Status SHALL NOT answer the checkpoint or change any file.

#### Scenario: Checkpoint waiting
- **GIVEN** the `M4` checkpoint after `T3` is reached and not answered
- **WHEN** the user runs `/kit:status`
- **THEN** the `M4` row's status says "checkpoint reached: continue or switch", and the last line names `/kit:roadmap`
- **AND** no file is created or changed

#### Scenario: Checkpoint on a planned milestone
- **GIVEN** planned `M5` has a checkpoint after the archive of `a-api`, and `a-api` is archived
- **WHEN** the user runs `/kit:status`
- **THEN** Now has an `M5` row whose status says the checkpoint is reached, and the handoff names `/kit:roadmap`

### Requirement: Status marks the session's track
`/kit:status` SHALL report the session's track (ID, source) when one is found, and list that track first in Now, marked "this session".

#### Scenario: Two tracks
- **WHEN** M28 and M21 are active and the session's track is M21
- **THEN** status lists M21 first in Now, marked "this session"

### Requirement: Heads-up when the roadmap changed on main
`/kit:next` and `/kit:status` SHALL show at most 3 lines naming what changed in the roadmap on the main branch since the current branch started: the order, a milestone file, or a new drift entry. The session's track SHALL come first, and more than 3 changes SHALL end with "and N more". They SHALL read git refs already on the machine, never fetch, and store nothing. A hint to fetch, when the last fetch is over a day old, is one extra line.

#### Scenario: Order changed on main
- **GIVEN** Bob moved `M6` before `M7` on main after Alice's branch started
- **WHEN** Alice runs `/kit:next` on her branch
- **THEN** she sees one line like "Since you branched, main changed the roadmap: M6 moved before M7"

#### Scenario: Track first
- **GIVEN** Alice's session track is `M7`, and main changed `M4`'s and `M7`'s milestone files since her branch started
- **WHEN** she runs `/kit:status`
- **THEN** the `M7` line comes first

#### Scenario: Nothing changed
- **GIVEN** main has no roadmap change since the branch started
- **WHEN** the user runs `/kit:next`
- **THEN** no heads-up line is shown

#### Scenario: Branch updated
- **GIVEN** a heads-up was shown
- **WHEN** the user merges or rebases main into the branch and runs `/kit:next` again
- **THEN** no heads-up line is shown

#### Scenario: No main to compare
- **GIVEN** the user is on main itself, or the repo has no main or master branch
- **WHEN** the user runs `/kit:next`
- **THEN** no heads-up line is shown

#### Scenario: Last fetch is old
- **GIVEN** main is `origin/main` and the last `git fetch` was 3 days ago
- **WHEN** the user runs `/kit:next` on a branch
- **THEN** one line says main may be out of date and suggests `git fetch`, and nothing is fetched

#### Scenario: More than 3 changes
- **GIVEN** main changed 5 milestone files since the branch started
- **WHEN** the user runs `/kit:status`
- **THEN** 3 lines are shown, the last ending with "and 2 more"

### Requirement: Rebuild advice for a generated page in conflict
When the docs page (`<knowledge>/docs/index.html`) or the reports page has a merge conflict, `/kit:next` SHALL say to rebuild it with its command instead of merging it by hand.

#### Scenario: Docs page in conflict
- **GIVEN** a merge left `knowledge/docs/index.html` with a conflict
- **WHEN** the user runs `/kit:next`
- **THEN** it says to rebuild the page with `docs.mjs build` and mark it resolved, rather than edit the conflict

### Requirement: Unclosed change in status
When the change archived last isn't closed yet, `/kit:status` SHALL show one line that names it, what's left, and `/kit:close`. When it is closed, status SHALL show nothing about it.

#### Scenario: Forgotten close
- **GIVEN** `add-x` was archived last and its worktree is still there
- **WHEN** the user runs `/kit:status`
- **THEN** one line says `add-x` is archived but not closed, names the worktree as what's left, and gives `/kit:close add-x`

#### Scenario: Archived in its worktree
- **GIVEN** `add-x` was archived in its own worktree, and the main checkout still has it active
- **WHEN** the user runs `/kit:status` from the main checkout
- **THEN** the line says `add-x` isn't closed yet, and `add-x` isn't listed as work under way

#### Scenario: Everything closed
- **GIVEN** the change archived last is closed
- **WHEN** the user runs `/kit:status`
- **THEN** the report has no line about closing

### Requirement: Other builds in status
Status SHALL list the changes being built in this project's other checkouts on this computer, each with its folder, its tasks done and what it waits for, and the verify runs going now. It SHALL show nothing when there are none. It SHALL NOT claim that a session is open.

#### Scenario: Two builds in worktrees
- **GIVEN** `add-a` and `add-b` are built in their own worktrees, and `add-b` waits for `add-a`
- **WHEN** status runs in the main checkout
- **THEN** it lists both with their folders and tasks done, and says `add-a` isn't merged yet

#### Scenario: One session
- **GIVEN** one change under way in the main checkout, with no other worktree and no waiting line
- **WHEN** status runs
- **THEN** it shows no list of other builds

#### Scenario: Stopped test run
- **GIVEN** a verify run was stopped by a crash
- **WHEN** status runs
- **THEN** it doesn't show that run
