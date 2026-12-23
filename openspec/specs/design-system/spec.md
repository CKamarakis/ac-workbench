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

#### Scenario: Compacted DESIGN.md read
- **GIVEN** Impeccable compacted DESIGN.md: it holds `<!-- impeccable:design-map -->`, and `.impeccable/design-full.md` holds the full text with 22 entries
- **WHEN** the kit reads the component list (status, check, the shortlist, stories, registered or reuse first)
- **THEN** it reads the 22 entries from `.impeccable/design-full.md`, and status says DESIGN.md is usable for reuse first

#### Scenario: Map without its full text
- **GIVEN** DESIGN.md holds the map marker but `.impeccable/design-full.md` is missing
- **WHEN** the kit reads the component list
- **THEN** it reads DESIGN.md and says the full text Impeccable moved out is missing, naming the file

#### Scenario: Entry added after a compaction
- **GIVEN** DESIGN.md is compacted
- **WHEN** the kit adds a component entry
- **THEN** the entry goes into `.impeccable/design-full.md`, DESIGN.md is not edited, and the kit says once that Impeccable's short map won't list the new component until it's compacted again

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

#### Scenario: Popup props alone
- **GIVEN** two components that share only `item`, `open` and `onOpenChange`, or only the positioning props every popup takes (`align`, `alignOffset`, `side`, `sideOffset`)
- **WHEN** the shortlist is built
- **THEN** they are not grouped

#### Scenario: Popup props with other shared props
- **GIVEN** two components that share `anchor`, `editor`, `noteId`, `open` and `onOpenChange`
- **WHEN** the shortlist is built
- **THEN** they are grouped on `anchor`, `editor` and `noteId`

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

### Requirement: Component page offered and set up on a yes
In a web-ui project with a DESIGN.md that names component files, `/kit:design-system` SHALL offer the component page: a site with one docs page per DESIGN.md component. It SHALL install nothing without the user's yes. On a yes it SHALL set the page up and then list every project file the setup changed or added.

#### Scenario: Offered
- **GIVEN** a web-ui project whose DESIGN.md names component files, and no component page
- **WHEN** the user runs `/kit:design-system`
- **THEN** it offers the component page, and installs nothing until the user says yes

#### Scenario: Declined
- **GIVEN** the user says no to the component page
- **WHEN** the run goes on
- **THEN** no package or file for the page is added, and the rest of the run works as before

#### Scenario: Files listed after setup
- **GIVEN** the user says yes
- **WHEN** the setup ends
- **THEN** the run lists every project file it changed or added, `package.json` and the test configuration included

#### Scenario: Uncommitted changes first
- **GIVEN** the project has uncommitted changes
- **WHEN** the user says yes to the component page
- **THEN** the run asks to commit them first, so the list of changed files covers only the setup

#### Scenario: Setup fails partway
- **GIVEN** the install or the story writing fails
- **WHEN** the run stops
- **THEN** it shows the error and the files changed so far, and offers the undo steps, undoing nothing without a yes

#### Scenario: Tested Storybook version installed
- **GIVEN** the registry records Storybook as tested with 11.0.7, and a newer Storybook is out
- **WHEN** the user says yes to the component page
- **THEN** the setup installs Storybook 11.0.7 with the project's package manager

#### Scenario: No tested version on record
- **GIVEN** the registry has no tested Storybook version
- **WHEN** the user says yes to the component page
- **THEN** the setup installs the latest Storybook and says it wasn't tested by the kit

#### Scenario: Windows blocks a file
- **GIVEN** the install stops with "An Application Control policy has blocked this file"
- **WHEN** the run reports the failure
- **THEN** it says Windows security refused the file, names the file, changes no Windows setting, and offers the undo and a later retry

### Requirement: Stories for every DESIGN.md component
Each DESIGN.md Components entry that names a file SHALL get a docs page with a live example of each variant the entry names, plus disabled and loading where the component has them. A component that needs app data, sign-in or other app state SHALL be shown with made-up sample data. A component that still can't show on its own SHALL be left out and listed with the reason. Page titles SHALL be the DESIGN.md entry names.

#### Scenario: Variants shown
- **GIVEN** a DESIGN.md entry "Buttons" naming primary, outline, ghost and destructive, for a component that has a disabled state
- **WHEN** its stories are written
- **THEN** its docs page, titled "Buttons", shows a live example of each of the four variants and of disabled

#### Scenario: Needs app data
- **GIVEN** a component that shows a list loaded from the app's data
- **WHEN** its stories are written
- **THEN** its examples use made-up sample data, and the app's data is not touched

#### Scenario: Can't show on its own
- **GIVEN** a component that can't show anything outside the running app, even with sample data
- **WHEN** the stories are written
- **THEN** it gets no docs page, and the run lists it with the reason

### Requirement: Descriptions read from DESIGN.md
A docs page's description SHALL be the component's DESIGN.md section, read when the page is built. The text SHALL NOT be copied into a story or a comment. When a story asks for a section DESIGN.md no longer has, the page SHALL still build and show a note naming the missing section.

#### Scenario: Description shown
- **GIVEN** DESIGN.md's "Buttons" section starts "Compact and confident"
- **WHEN** the component page is built
- **THEN** the Buttons docs page shows that section as its description, and no story file contains the text

#### Scenario: DESIGN.md edited
- **GIVEN** the user edits the "Buttons" section
- **WHEN** the page is built again
- **THEN** the docs page shows the new text with no story edited

#### Scenario: Heading renamed
- **GIVEN** the "Buttons" heading is renamed "Actions" and a story still asks for "Buttons"
- **WHEN** the page is built
- **THEN** the build succeeds, and the docs page says there is no DESIGN.md section named "Buttons"

#### Scenario: Compacted DESIGN.md on the page
- **GIVEN** DESIGN.md is compacted and its "Buttons" section is in `.impeccable/design-full.md`
- **WHEN** the component page is built
- **THEN** the Buttons docs page shows that section, not a missing-section note

#### Scenario: Page set up by an older kit
- **GIVEN** a component page set up by kit 2.6.0, with its helper files unedited
- **WHEN** `/kit:design-system` runs again
- **THEN** the helpers are replaced with ones that read a compacted DESIGN.md, the 2.6.0 type file the page no longer needs is removed, and a helper the user edited is kept and asked about

### Requirement: Second run adds only missing stories
When the component page already exists, `/kit:design-system` SHALL write stories only for DESIGN.md components that have none. It SHALL NOT overwrite or rewrite an existing story. Stories for components no longer in DESIGN.md SHALL be listed for the user to decide.

#### Scenario: New entry
- **GIVEN** a component page with stories for 10 entries, and DESIGN.md now has 11
- **WHEN** the user runs `/kit:design-system`
- **THEN** it writes stories for the new entry only

#### Scenario: Hand-edited story
- **GIVEN** the user edited the Buttons story by hand
- **WHEN** `/kit:design-system` runs again
- **THEN** the Buttons story is unchanged

#### Scenario: Entry removed
- **GIVEN** a story for "Due badge", and DESIGN.md no longer has that entry
- **WHEN** `/kit:design-system` runs
- **THEN** it lists the Due badge story and asks what to do, and changes nothing without an answer

### Requirement: The page looks like the app
The component page SHALL use the app's fonts and switch light and dark the way the app does. A story test SHALL fail when the page shows a font other than the app's.

#### Scenario: Fonts from the root layout
- **GIVEN** an app that sets its fonts in its root layout
- **WHEN** the component page is set up
- **THEN** the examples use the app's fonts, and the font story test passes

#### Scenario: Wrong font
- **GIVEN** the page shows the browser's default font instead of the app's
- **WHEN** the story tests run
- **THEN** the font test fails and names the font it found

#### Scenario: Dark mode
- **GIVEN** an app that switches dark mode with a `dark` class on the page
- **WHEN** the user picks dark in the page's toolbar
- **THEN** the examples show in the app's dark theme

### Requirement: Phone use
The component page SHALL let the user see any example at phone width from the desktop page, and SHALL be usable on a phone-sized screen. The kit SHALL NOT add a server to reach it from a phone (user, 2026-12-21).

#### Scenario: Phone width
- **GIVEN** the built page opened at 390 px wide
- **WHEN** it loads
- **THEN** it shows the phone layout, with the menu reachable and the docs page in one column

#### Scenario: Phone width from the desktop
- **GIVEN** the docs page for Buttons on a desktop browser
- **WHEN** the user picks a phone width in the page's toolbar
- **THEN** the examples show at that width

### Requirement: Accessibility checks warn
The accessibility check SHALL run on every story and report problems as warnings. A problem SHALL NOT fail the story tests or block the archive.

#### Scenario: Low contrast
- **GIVEN** a button whose text contrast is below 4.5:1
- **WHEN** the story tests run
- **THEN** the problem is reported for that story, and the tests still pass

#### Scenario: Warning names the element
- **GIVEN** a story whose button text has a contrast of 4.0:1
- **WHEN** the story tests run and their results are read with `design-system.mjs story-report`
- **THEN** the warning names the story, the element and the contrast it found, and the tests still pass

### Requirement: Stories matched with DESIGN.md
The kit SHALL be able to list, without running the page, the DESIGN.md entries with no story, the stories that ask for a section DESIGN.md doesn't have, and the stories for components no longer in DESIGN.md.

#### Scenario: Gaps listed
- **GIVEN** DESIGN.md entries "Buttons" and "Tabs", a story for Buttons, and a story asking for "Toasts"
- **WHEN** the stories are matched
- **THEN** "Tabs" is listed as having no story, and the Toasts story as asking for a missing section

### Requirement: Companion file refresh offered after kit edits
After a kit step edits DESIGN.md's full text (the first run, reuse answers at ready, registration while building or at verify), and the project has Impeccable's companion file `.impeccable/design.json`, the kit SHALL offer once in that step to refresh the companion file through `/impeccable document`, companion only. The kit SHALL NOT mark the companion file as current itself.

#### Scenario: Offered after registration
- **GIVEN** a project with `.impeccable/design.json`
- **WHEN** verify registers a new component in DESIGN.md
- **THEN** at the end of the step the kit offers once to refresh Impeccable's companion file, and on a no it changes nothing

#### Scenario: No companion file
- **GIVEN** a project without `.impeccable/design.json`
- **WHEN** the kit edits DESIGN.md
- **THEN** no refresh is offered

#### Scenario: Never stamped by the kit
- **GIVEN** Impeccable's doctor reports the companion file as stale
- **WHEN** any kit step runs
- **THEN** the kit never runs `impeccable design-sidecar stamp` on its own

### Requirement: Large DESIGN.md note explained
When Impeccable's doctor or its once-a-week note raises `design-md-sprawl` in a kit project, the kit SHALL say once in that step that it's expected (the component list makes DESIGN.md long, and Impeccable already hands agents a short map), that compacting is optional and the kit works either way. The kit SHALL NOT compact DESIGN.md and SHALL NOT turn off Impeccable's checks.

#### Scenario: Note explained
- **GIVEN** doctor lists `design-md-sprawl` while `/kit:design-system` runs
- **WHEN** the step reports
- **THEN** it says the note is expected in a kit project and compacting is optional, and runs no compaction

#### Scenario: User compacts anyway
- **GIVEN** the user asks to compact DESIGN.md
- **WHEN** Impeccable compacts it
- **THEN** the kit's next read finds the full text in `.impeccable/design-full.md` and nothing breaks
