## MODIFIED Requirements

### Requirement: Loose ends file
A project's loose ends SHALL live in `<knowledge>/loose-ends/`, one file per item. A new item's file SHALL be named by its added date and a short random part, never by its ID. Each item has a fixed set of fields and no rank, due date or other time field. The folder is optional: with no folder and no old file, every reader treats the project as having no loose ends.

#### Scenario: Add an item
- **GIVEN** a project with no loose ends file
- **WHEN** the user adds "openspec not on agent PATH" as kind `friction`, origin `chat`, tag `windows`
- **THEN** a file in `<knowledge>/loose-ends/` holds item `L1`, state `open`, today's date and source `chat`

#### Scenario: IDs never reused
- **GIVEN** items `L1` and `L2`, with `L2` dropped
- **WHEN** a new item is added
- **THEN** it is `L3`

#### Scenario: Unknown kind refused
- **WHEN** an item is added with kind `urgent`
- **THEN** nothing is written and the error names the allowed kinds

#### Scenario: Fields of an item
- **WHEN** an item is stored
- **THEN** it has an ID (`L1`, `L2`, ...) that is never reused and never changed, except a duplicate after a merge renumbered on the user's yes, a one-line text, a kind (`check`, `friction`, `debt`, `idea`, `cleanup` or `accepted`) and an origin (`chat`, `build`, `review`, `verify` or `note`)
- **AND** it has optional free tags, an important marker, an optional `blocks` target (a milestone ID, a change name or a loose end ID), the date it was added and a source (a path or "chat")
- **AND** it has a state (`open`, `done` or `dropped`), with the date and a reason for done and dropped

#### Scenario: No time fields
- **WHEN** an item is stored
- **THEN** it has no rank, no due date and no other time field

#### Scenario: Old file moved once
- **GIVEN** `loose-ends.md` holds `L1` to `L55`
- **WHEN** the updated kit first adds or changes a loose end
- **THEN** `<knowledge>/loose-ends/` holds `L1.md` to `L55.md` plus the new item, `loose-ends.md` is gone, and every item, state and ID is the same as before

#### Scenario: Two people move the old file
- **GIVEN** Alice and Bob both update the kit and each add a loose end on their own branch
- **WHEN** both branches are merged
- **THEN** git reports no conflict: the moved files are the same on both branches

#### Scenario: Two people edit different old items
- **GIVEN** Alice closes `L12` and Bob closes `L30` on their own branches
- **WHEN** both branches are merged
- **THEN** git reports no conflict and both are closed

#### Scenario: Two branches add a loose end
- **GIVEN** Alice and Bob each add a loose end on their own branch from the same main
- **WHEN** both branches are merged
- **THEN** git reports no conflict and both items are listed

## ADDED Requirements

### Requirement: Old loose ends file moved once
The first loose-end write after the update SHALL move every item of an old `<knowledge>/loose-ends.md` into its own file named by its ID, with every field kept, and remove `loose-ends.md`. The moved files SHALL be the same on every machine.

#### Scenario: Moved files match
- **GIVEN** the same `loose-ends.md` on two branches
- **WHEN** each branch moves it
- **THEN** both produce byte-identical files

### Requirement: Duplicate loose end ID after a merge
When two items share an ID, `/kit:loose-ends` and its list SHALL name the clash with both texts. On the user's yes, the item whose file was added later on the main branch (by git history, else by added date, else by file name) SHALL get the next free ID and a `was <old ID>` field, shown in the list. Nothing SHALL be renumbered without the yes.

#### Scenario: Clash found and fixed
- **GIVEN** after a merge, Alice's and Bob's items are both `L56`, and Bob's file reached main later
- **WHEN** the user lists loose ends and says yes to the fix
- **THEN** Bob's item becomes `L57` with `was L56`, and Alice's stays `L56`

#### Scenario: Clash left as it is
- **GIVEN** two items share `L56`
- **WHEN** the user says no
- **THEN** nothing changes and the clash is named again on the next list
