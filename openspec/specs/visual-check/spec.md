# visual-check Specification

## Purpose

After Claude builds or changes a screen in a web-ui project, it looks at the result in pictures, fixes clear layout mistakes, shows the user the pictures on one local page, and keeps a few of them with the change.

## Requirements

### Requirement: Visual check offered at the start of apply
In a web-ui project, when a change touches a screen, or it's unclear whether it does, the agent SHALL ask once at the start of `/openspec-apply-change` whether to run a visual check when the build is done. A change touches a screen when its `design.md` or `tasks.md` names pages, components, styles or code that generates pages users see. Outside web-ui projects, and for a change with no screen, the agent SHALL ask nothing and take no pictures.

#### Scenario: Change with a screen
- **GIVEN** a web-ui project whose change's tasks name a new settings page
- **WHEN** apply starts
- **THEN** the agent asks once whether to run a visual check at the end

#### Scenario: Change without a screen
- **GIVEN** a web-ui project whose change only touches a database script
- **WHEN** apply starts
- **THEN** the agent asks nothing about a visual check and takes no pictures

#### Scenario: Unclear whether it touches a screen
- **GIVEN** a web-ui project whose change touches a shared helper that some pages use
- **WHEN** apply starts
- **THEN** the agent asks the same one question

#### Scenario: Not a web-ui project
- **GIVEN** a project that isn't web-ui
- **WHEN** apply starts on any change
- **THEN** the agent asks nothing about a visual check

### Requirement: Visual check takes pictures at desktop and phone width
When the user chose the check and the build is done, or when the user asks for one at any time, the agent SHALL open each changed screen in the running app with the Playwright CLI, at desktop width and at phone width, and take a picture of each. It SHALL run before `/kit:verify`, so its fixes are verified once.

#### Scenario: Check after the build
- **GIVEN** the user chose the visual check for a change that adds a settings page
- **WHEN** the last task is done
- **THEN** the agent takes a desktop and a phone picture of the settings page before offering verify

#### Scenario: Asked for directly
- **WHEN** the user says "check how it looks" after a change to the header
- **THEN** the agent runs the same check on the screens with the header

#### Scenario: Screen behind a login
- **GIVEN** the changed page needs a login and `.env.local` names a test account
- **WHEN** the check opens it
- **THEN** the agent logs in with that account without printing the password, and takes the pictures

#### Scenario: App can't run
- **GIVEN** the app has no dev server script, or it fails to start
- **WHEN** the check starts
- **THEN** the agent says why in one line, takes no pictures, and the build ends as usual

### Requirement: Layout mistakes fixed, everything else asked or reported
For each picture, the agent SHALL fix a clear layout mistake (overlapping parts, a broken layout, cut-off text) and take the picture again, at most twice per screen. What is still wrong after that SHALL be reported, not fixed. It SHALL ask the user about matters of taste and not change them on its own. A screen that doesn't match the spec SHALL be reported as a mismatch and not changed, so the user decides.

#### Scenario: Overlap fixed
- **GIVEN** the phone picture shows the save button over the last field
- **WHEN** the agent reviews it
- **THEN** it fixes the layout, takes the phone picture again, and lists the fix

#### Scenario: Still wrong after two retakes
- **GIVEN** the agent fixed the same screen twice and the phone picture still shows cut-off text
- **WHEN** it reviews the second retake
- **THEN** it stops fixing that screen and lists what is still wrong on the results page

#### Scenario: Matter of taste
- **GIVEN** the agent thinks the heading would look better smaller
- **WHEN** it reviews the pictures
- **THEN** it asks the user and changes nothing without a yes

#### Scenario: Spec mismatch
- **GIVEN** the spec says the page shows a "Cancel" link and the picture has none
- **WHEN** the agent reviews it
- **THEN** it lists the mismatch on the results page and changes nothing

### Requirement: Results on one local page
When the check ends, the agent SHALL open one local page with the desktop and phone pictures, a caption for each, the list of fixes and the list of mismatches. The page and the working pictures SHALL stay on the user's computer and SHALL never be committed.

#### Scenario: Page after the check
- **WHEN** the check ends with two fixes and one mismatch
- **THEN** a local page opens showing each screen at desktop and phone width with captions, the two fixes and the mismatch

#### Scenario: Working pictures never committed
- **GIVEN** a change with working pictures
- **WHEN** the user runs `git status`
- **THEN** the working pictures and the results page are not listed, because the kit's `.gitignore` block covers them

#### Scenario: Project not re-synced yet
- **GIVEN** a project whose `.gitignore` doesn't cover the working pictures yet
- **WHEN** `/kit:close` runs
- **THEN** the working pictures stay out of its commit, and close says to re-sync with `/kit:start`

#### Scenario: Picture opened full size
- **WHEN** the user clicks a picture on the results page
- **THEN** it opens at full size in a new tab

### Requirement: Pictures kept at close
Before its one commit, `/kit:close` SHALL recommend up to 3 final pictures with a reason each, show them all on a local page, and let the user keep those, pick 1 to 3 of their own, or keep none. It SHALL warn that kept pictures go public once pushed when the repository is public or unknown. Kept pictures SHALL go in the archived change's `pictures/` folder. No pictures, no question.

#### Scenario: Two pictures kept
- **GIVEN** an archived change with six working pictures
- **WHEN** `/kit:close` runs and the user picks two
- **THEN** the two are copied into the archived change's `pictures/` folder and are part of the close commit

#### Scenario: Keep choice made at the check
- **GIVEN** the visual check has just shown its results page
- **WHEN** the user answers "Let Claude pick" to the one question about keeping pictures
- **THEN** `/kit:close` later keeps Claude's recommended pictures without asking again, and lists them with their reasons and the page link

#### Scenario: Claude recommends which to keep
- **GIVEN** an archived change with seven final pictures
- **WHEN** `/kit:close` reaches the pictures step
- **THEN** Claude recommends up to 3, each with a one-line reason, opens a local page showing every picture with its file name and the recommended ones at the top, and asks one question: keep these, pick my own, or keep none

#### Scenario: Public repository
- **GIVEN** the repository is public on GitHub
- **WHEN** the agent asks which pictures to keep
- **THEN** it says the kept pictures will be public once pushed

#### Scenario: Pictures swapped
- **GIVEN** three pictures kept at close
- **WHEN** the user keeps a different one instead
- **THEN** only the new one is in the `pictures/` folder

#### Scenario: Pictures can't be read
- **GIVEN** a change whose picture list is broken
- **WHEN** `/kit:close` runs
- **THEN** it says the pictures can't be read, instead of skipping them as if there were none

#### Scenario: None kept
- **WHEN** the user keeps no pictures
- **THEN** no `pictures/` folder is created

#### Scenario: No pictures
- **GIVEN** a change that had no visual check
- **WHEN** `/kit:close` runs
- **THEN** nothing is asked about pictures
