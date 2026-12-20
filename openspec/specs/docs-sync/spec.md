# docs-sync Specification

## Purpose
Brings a change's specs and design up to date with what was actually built, before archive turns them into the project's living record, and asks the user about built behavior that may not be what they want.

## Requirements

### Requirement: Docs sync sources
The docs sync SHALL run as part of the verify step for one change and gather what the build left behind: the apply receipt, the commits, the diff and the dependency changes. When the artifacts were last edited before code commits were made, the report SHALL say so, with the date and the count.

#### Scenario: Docs stopped early
- **GIVEN** a change whose `design.md` and specs were last committed on 2026-10-10, followed by 29 code commits
- **WHEN** the docs sync runs
- **THEN** it reports "docs last updated 2026-10-10; 29 code commits since"

#### Scenario: No apply receipt
- **GIVEN** a plain OpenSpec change with no `apply.md`
- **WHEN** the docs sync runs
- **THEN** it works from the commits and the diff alone, and says the apply receipt was missing

#### Scenario: What the docs sync gathers
- **WHEN** the docs sync runs
- **THEN** it gathers the decisions the build recorded, from the change's apply receipt (`apply.md`) when one exists
- **AND** it gathers the commits since the change's artifacts were last edited, with a count of the code commits among them
- **AND** it gathers the change's diff
- **AND** it gathers the dependencies added or removed in `package.json` since the change started

### Requirement: Sort what was built
The docs sync SHALL sort each item it finds as a behavior, a decision with depth, or how the build ran, and every apply-receipt item SHALL end up either proposed or left out. The verify script SHALL refuse a docs-sync summary whose proposed and left-out counts don't cover every receipt item.

#### Scenario: Behavior found in the receipt
- **GIVEN** the apply receipt says "Fit on a single sticky zooms close to 350%" and no scenario covers fitting one item
- **WHEN** the docs sync runs
- **THEN** it proposes a scenario for fitting a single item under the fit requirement

#### Scenario: Process ruling left out
- **GIVEN** the apply receipt says "the speed test runs its own dev server on port 3101"
- **WHEN** the docs sync runs
- **THEN** the item is listed as left out (how the build ran), and nothing is proposed

#### Scenario: Receipt item not sorted
- **GIVEN** the apply receipt has 20 items
- **WHEN** the agent records a docs sync with 10 proposed and 6 left out
- **THEN** the script stops and says that 4 receipt items aren't sorted, and nothing is recorded

#### Scenario: Behavior proposed as a scenario
- **WHEN** the docs sync finds a behavior, something the user can observe
- **THEN** it proposes it as a spec scenario in the change's delta specs (Given/When/Then)

#### Scenario: Decision with depth proposed for design.md
- **WHEN** the docs sync finds a decision with depth, a choice that trades something, shapes more than one behavior, or would surprise someone later
- **THEN** it proposes it for `design.md`, with its reason

#### Scenario: How the build ran left out
- **WHEN** the docs sync finds process detail such as push cadence, task dispatch or test ports
- **THEN** it doesn't propose it for the docs
- **AND** it lists it in one line as left out

#### Scenario: Small decision not proposed
- **WHEN** the docs sync finds a small or preference decision
- **THEN** it doesn't propose it for `design.md` just to give it a reason

#### Scenario: Visible changes count as behavior
- **WHEN** an item sits under the apply receipt's "Visible changes"
- **THEN** the docs sync treats it as a behavior and never leaves it out

### Requirement: Flag built behavior that may be unwanted
The docs sync SHALL flag an item when the built behavior changes what the user sees in a way the specs did not plan, or when it could lose or hide the user's data. A flagged item SHALL be asked as "this is what was built; is it what you want?", with options to keep it (then documented as is) or to change it (then recorded as an open decision and not documented as final).

#### Scenario: Possible data loss
- **GIVEN** the build loads a corrupt saved board as an empty board
- **WHEN** the docs sync runs
- **THEN** the item is flagged and asked before any spec text is written for it

### Requirement: Unplanned dependencies
The docs sync SHALL list each dependency added during the change that the change's proposal, design and tasks do not mention, and SHALL ask whether to keep it. A kept one SHALL get its reason written into `design.md`. Removed dependencies SHALL be listed for information.

#### Scenario: Test helper slipped in
- **GIVEN** the change added `fake-indexeddb` to devDependencies and no change artifact mentions it
- **WHEN** the docs sync runs
- **THEN** an `unplanned-tool` item asks whether to keep `fake-indexeddb` and why

### Requirement: Updates only on a yes
The docs sync SHALL propose each update, show the text it would write and where, and SHALL write it only after the user says yes to that item. Each item SHALL be recorded in the change's decision record with its outcome. The docs sync SHALL be advisory: it SHALL NOT add a HARD item to the verify report.

#### Scenario: User declines an update
- **WHEN** the user says no to a proposed scenario
- **THEN** nothing is written for it, the item is recorded as decided ("not documented"), and verify's result is unchanged

### Requirement: Foundation card proposals
In a project that uses the living docs, when a decision with depth shapes more than one sub-feature or trades a limit for a gain across the product, the docs sync SHALL also propose a foundation card for it. It SHALL write the card only on a yes, like every other docs-sync update.

#### Scenario: Choice that shapes several sub-features
- **GIVEN** the build chose to draw Canvas on a canvas, which affects stickies, moving around and accessibility
- **WHEN** the docs sync runs
- **THEN** it proposes the `design.md` decision and a foundation card "Canvas draws on a canvas", each written only on a yes

#### Scenario: Project without living docs
- **GIVEN** a project with no `knowledge/docs/` folder
- **WHEN** the docs sync finds a decision that shapes several sub-features
- **THEN** it proposes the `design.md` decision only, and no card

#### Scenario: Decision limited to one sub-feature
- **GIVEN** a decision with depth that affects only Saving
- **WHEN** the docs sync runs
- **THEN** it is proposed for `design.md` only, with no card

#### Scenario: Which projects use the living docs
- **WHEN** a project has a `knowledge/docs/` folder
- **THEN** the docs sync treats it as using the living docs

#### Scenario: Limit traded for a gain
- **GIVEN** a project with a `knowledge/docs/` folder
- **WHEN** the docs sync finds a decision with depth that trades a limit for a gain across the product
- **THEN** it proposes a foundation card for it, written only on a yes

#### Scenario: New card or update
- **WHEN** the docs sync proposes a foundation card
- **THEN** it is either a new card or an update to an existing card
- **AND** it uses the card format of the living docs

#### Scenario: Card replaced, not deleted
- **WHEN** a decision replaces what an existing foundation card says
- **THEN** the docs sync proposes marking that card `replaced` rather than deleting it
