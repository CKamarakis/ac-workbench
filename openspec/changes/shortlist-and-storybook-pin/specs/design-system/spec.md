## MODIFIED Requirements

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
