## ADDED Requirements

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
