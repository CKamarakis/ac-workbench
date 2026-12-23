## MODIFIED Requirements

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

## ADDED Requirements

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
