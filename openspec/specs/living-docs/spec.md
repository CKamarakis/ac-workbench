# living-docs Specification

## Purpose
Gives each project that opts in one browsable docs page: what the product does (Given/When/Then user stories per sub-feature), why where a decision has depth, foundation cards, a tools inventory, history and open decisions. The page is rebuilt from the project's own specs, archived changes and curated notes at no token cost.

## Requirements

### Requirement: Living docs are optional
The living docs SHALL be opt-in per project. A project uses them once `/kit:docs` has created `knowledge/docs/`. Until then no kit step SHALL create docs files, propose foundation cards, or remind about the docs page. `/kit:docs` SHALL work on a project that is already under way, drafting notes from its existing specs and archived changes.

#### Scenario: Small project never opts in
- **GIVEN** a project set up with `/kit:start` where `/kit:docs` was never run
- **WHEN** a change is verified and archived
- **THEN** no docs file is created, no card is proposed, and no docs reminder is shown

#### Scenario: Adopted mid-project
- **GIVEN** a project with 5 archived changes and no `knowledge/docs/`
- **WHEN** the user runs `/kit:docs`
- **THEN** it drafts notes for the existing specs and builds the page

### Requirement: Curated docs notes
A project's living docs SHALL keep the content that specs don't hold in committed Markdown files: capability notes, a tools inventory and foundation cards. A replaced card SHALL stay, and a "why" entry SHALL be written only for a decision with depth. An empty "why" is valid.

#### Scenario: Card replaced
- **GIVEN** the card "Canvas draws on a canvas" is replaced by a later choice
- **WHEN** the replacement is recorded
- **THEN** the old card stays with status `replaced`, naming the new card and the reason

#### Scenario: Small choice gets no why
- **GIVEN** a requirement whose only decision was a default colour
- **WHEN** `/kit:docs` drafts its capability note
- **THEN** no "why" entry is drafted for that requirement

#### Scenario: Capability note layout
- **WHEN** a capability note is written
- **THEN** it is at `knowledge/docs/<capability-path>.md` with an optional `## How it works, roughly` section and a `## Why` section
- **AND** the Why section is a list of entries, each starting with the name of the requirement it explains

#### Scenario: Tools inventory layout
- **WHEN** the tools inventory is written
- **THEN** it is at `knowledge/docs/tools.md`, grouped by purpose
- **AND** each tool lists its packages, what it's for, the features that use it, the change that added it, and whether it is dev-only

#### Scenario: Foundation card layout
- **WHEN** a foundation card is written
- **THEN** it is at `knowledge/foundations/<slug>.md` (app-wide) or `knowledge/foundations/<product>/<slug>.md` (one product)
- **AND** it has a title, a status (`current` or `replaced`) and the sections In short, Why (evidence), Gives you, Limits you, Revisit if, Affects and History

#### Scenario: Decision with depth gets a why
- **WHEN** a decision trades something, shapes more than one behavior, or would surprise someone later
- **THEN** it counts as a decision with depth, the only kind that gets a "why" entry

### Requirement: Docs scan
`docs.mjs scan` SHALL report the project's specs, missing and stale capability notes, tools the inventory and `package.json` disagree on, foundation cards, and whether the page is out of date. A missing source SHALL be reported, never treated as an error.

#### Scenario: Stale note
- **GIVEN** `knowledge/docs/canvas/stickies.md` was last committed on 2026-10-10 and a change touching `canvas/stickies` was archived on 2026-10-12
- **WHEN** the scan runs
- **THEN** that note is listed as stale, naming the archived change

#### Scenario: Unlisted tool
- **GIVEN** `package.json` has `fake-indexeddb` and `tools.md` doesn't mention it
- **WHEN** the scan runs
- **THEN** `fake-indexeddb` is listed as not in the inventory

#### Scenario: Specs listed
- **WHEN** the scan runs
- **THEN** each spec found is listed with its folder path and requirement count

#### Scenario: Missing and stale notes
- **WHEN** the scan runs
- **THEN** capability notes that are missing are listed
- **AND** a note last changed before the newest archived change that touched its capability is listed as stale

#### Scenario: Tools checked both ways
- **WHEN** the scan runs
- **THEN** tools in `package.json` dependencies or devDependencies that the inventory doesn't cover are listed
- **AND** inventory tools no longer in `package.json` are listed

#### Scenario: Cards and page age
- **WHEN** the scan runs
- **THEN** the foundation cards found are listed
- **AND** the scan says whether the page is older than the newest archived change

### Requirement: Draft notes on a yes
`/kit:docs` SHALL run the scan, draft only the missing or stale capability notes, inventory entries and foundation cards, write only what the user says yes to, and then build the page. It SHALL NOT edit specs, archived changes or `decisions.md`, and SHALL NOT commit.

#### Scenario: Nothing missing
- **GIVEN** the scan finds no missing or stale notes and no unlisted tools
- **WHEN** the user runs `/kit:docs`
- **THEN** nothing is asked, and the page is rebuilt

#### Scenario: User skips a draft
- **WHEN** the user picks skip for a drafted card
- **THEN** no file is written for it, and the next scan still lists it as missing

#### Scenario: Drafts shown in full before the question
- **GIVEN** three drafted notes, one of them 12 lines long
- **WHEN** /kit:docs asks which to write
- **THEN** every draft is shown in full in the message, numbered, and the questions name them by number; no draft text sits in an option preview

#### Scenario: Drafts asked about in one batch
- **GIVEN** `/kit:docs` has drafts to offer
- **WHEN** it asks the user about them
- **THEN** each draft is shown in full in its message, numbered, with where it will be written
- **AND** the user is asked per item in one batch (yes, change or skip), with each draft named by its number
- **AND** no draft text is put in a question's option preview

### Requirement: Docs page build
`docs.mjs build` SHALL write one self-contained HTML file at `knowledge/docs/index.html` that works offline (no network requests), with the tree, sub-feature pages, history and sort described in the requirements below. The build SHALL read requirement names from `spec.md` itself. It SHALL produce the same file for the same sources. Every piece of source text SHALL be HTML-escaped.

#### Scenario: Nested specs become a tree
- **GIVEN** specs at `openspec/specs/canvas/stickies/spec.md` and `openspec/specs/canvas/saving/spec.md`
- **WHEN** the page is built
- **THEN** the tree shows Canvas with the sub-features Stickies and Saving

#### Scenario: Scenario split
- **GIVEN** a scenario with a `- **GIVEN**`, a `- **WHEN**` and a `- **THEN**` line
- **WHEN** the page is built
- **THEN** the scenario shows three labelled rows

#### Scenario: Numbered user stories
- **GIVEN** a requirement with three scenarios
- **WHEN** the page is built
- **THEN** they show as stories 1, 2 and 3, each separated from the next

#### Scenario: Default sort
- **GIVEN** Saving was last changed on 2026-10-12 and Stickies on 2026-10-07
- **WHEN** the page opens
- **THEN** the tree lists Saving above Stickies, and the sort control shows "Last updated", newest first

#### Scenario: PRD link
- **GIVEN** the archived change that touched Stickies has `PRD: knowledge/prds/acme-canvas.md @ abc1234` in its proposal, and that PRD's title is "Canvas" with status `Shipped`
- **WHEN** the page is built
- **THEN** Stickies shows "From PRD: Canvas · Shipped"

#### Scenario: Products open and close
- **GIVEN** the product Canvas with the sub-features Stickies and Saving
- **WHEN** the user clicks Canvas in the left list
- **THEN** its sub-features collapse, and a second click opens them again

#### Scenario: Readable requirement text
- **GIVEN** a requirement whose text has a bullet list, **bold** words and `code`
- **WHEN** the page is built
- **THEN** it shows a list, bold text and code, with no Markdown symbols
- **AND** the sub-feature `prd-authoring` is titled "PRD authoring"

#### Scenario: PRD file no longer there
- **GIVEN** an archived proposal names `knowledge/prds/old.md`, and that file was deleted
- **WHEN** the page is built
- **THEN** the sub-feature shows "From PRD: knowledge/prds/old.md · unknown"

#### Scenario: Markup in spec text
- **GIVEN** a requirement whose text contains `<script>`
- **WHEN** the page is built
- **THEN** the page shows the text literally and runs no script from it

### Requirement: Open decisions on the page
The page SHALL show each `open` or `later` item from the decision records of active **and archived** changes as "undecided", with its question, date and change. An item SHALL appear on the sub-feature whose spec folder its `from` path names; otherwise it SHALL appear in an "Undecided" list for its change. An item from an archived change SHALL say which archived change it came from. A sub-feature with undecided items SHALL show their count in the tree.

#### Scenario: Undecided on a sub-feature
- **GIVEN** an open decision whose `from` is `specs/canvas/saving/spec.md:40`
- **WHEN** the page is built
- **THEN** Saving shows a badge "1" in the tree (tooltip "1 undecided"), and the item on its page

#### Scenario: Later decision survives the archive
- **GIVEN** a decision marked `later` in change `acme-canvas`
- **WHEN** `acme-canvas` is archived and the page is rebuilt
- **THEN** the item is still shown as undecided, labelled with the archived change `acme-canvas`

### Requirement: Missing sources degrade
The build SHALL NOT stop for a missing or broken source:
- no specs → the page says "no specs yet" and still shows foundations and tools;
- a spec that can't be parsed or an unreadable decision record → a warning row in its place;
- no `package.json` → the Tools panel says so;
- an archived change without specs → listed in history as "no spec changes".

#### Scenario: Project without specs
- **GIVEN** a project with foundation cards but no `openspec/specs/`
- **WHEN** the page is built
- **THEN** the page shows the cards and "no specs yet", and the build exits successfully

### Requirement: Page order and navigation are stable
The page SHALL order specs and tree entries the same way on every machine, whatever the system locale. Archived changes on the same day SHALL be ordered by when they were archived, newest first, so "changed by", history and the PRD shown name the latest one. Following a link to a sub-feature inside a collapsed product SHALL open that product in the tree.

#### Scenario: Two archives on one day
- **GIVEN** `2026-10-12-kit-docs` was archived after `2026-10-12-build-readiness`
- **WHEN** the page is built
- **THEN** history lists `kit-docs` first, and a requirement both touched shows "changed by kit-docs"

#### Scenario: Link into a collapsed product
- **GIVEN** the Canvas product is collapsed in the tree
- **WHEN** the user follows a link to `#spec/canvas/stickies`
- **THEN** Canvas opens and Stickies is shown as the current entry

### Requirement: One yes for a big batch
When more than 3 notes, cards or tools entries need drafting, the docs skill SHALL list them and ask once whether to write all, go one by one, or stop. On "write all" it SHALL draft them in parallel where the agent can (one agent per capability, then one per card), write them as uncommitted files, rebuild the page, and tell the user to review with git. Batches of 3 or fewer SHALL keep the question per draft.

#### Scenario: First run on a project with history
- **GIVEN** 8 capabilities without notes and several card candidates
- **WHEN** the user runs `/kit:docs` and answers "Write all"
- **THEN** one question was asked, the files are written uncommitted, the page is rebuilt, and the report says to review them with `git diff`

#### Scenario: A few new drafts
- **WHEN** 2 notes are missing
- **THEN** each draft is shown and asked about, as before

### Requirement: Code in notes renders as code
Text between backticks in a capability note's "How it works", its Why entries and foundation cards SHALL render as code on the page, escaped like all other text, with `[[card]]` links still working.

#### Scenario: Command in How it works
- **WHEN** a note's How it works says "Run `/kit:ready` first"
- **THEN** the page shows `/kit:ready` as code, with no backticks

### Requirement: Tree of products and sub-features
The page SHALL show a tree: App foundations, Tools, then products and sub-features from the spec folder paths (`canvas/stickies` → Canvas › Stickies; a flat spec is one level).

#### Scenario: Flat spec is one level
- **GIVEN** a spec at `openspec/specs/roadmap/spec.md`
- **WHEN** the page is built
- **THEN** the tree shows Roadmap as one entry with no product above it

### Requirement: Sub-feature page content
Each sub-feature page SHALL show "How it works, roughly" when its note has one, then each requirement with its scenarios (user stories) numbered from 1 within the requirement, visibly separated, and split into GIVEN, WHEN, THEN and AND rows. Each requirement SHALL show its "why" entries, the foundation cards they link, and the archived change that added or last changed it.

#### Scenario: Why and last change on a requirement
- **GIVEN** a requirement with a "why" entry linking `[[tools-per-project]]`, last changed by `kit-docs`
- **WHEN** the page is built
- **THEN** the requirement shows the why entry, a link to that card, and "changed by kit-docs"

### Requirement: PRD on a sub-feature
A sub-feature SHALL show the PRD it came from when an archived change that touched it names one in its proposal (`PRD: <path> @ <commit>`), with the PRD's title and status.

#### Scenario: No PRD named
- **GIVEN** no archived change that touched Saving names a PRD
- **WHEN** the page is built
- **THEN** Saving shows no "From PRD" line

### Requirement: Sub-feature history
Each sub-feature SHALL show a history of the archived changes that touched it, newest first, each with the first line of its proposal's Why.

#### Scenario: History newest first
- **GIVEN** Stickies was touched by changes archived on 2026-10-05 and 2026-10-12
- **WHEN** the page is built
- **THEN** its history lists the 2026-10-12 change first, each with the first line of its Why

### Requirement: Tree sort
The tree SHALL have a sort control: name, last updated or created, ascending or descending; the default is last updated, newest first. A sub-feature's created date is its oldest archived change, its updated date its newest; one never updated has the same date for both; a product takes the newest updated and oldest created of its sub-features. The sort applies among products and among each product's sub-features.

#### Scenario: Sort by name
- **GIVEN** the sub-features Saving and Stickies
- **WHEN** the user picks sort by name, ascending
- **THEN** Saving is listed above Stickies

### Requirement: Capability intro for a first-time reader
A capability note MAY start with a `title:` front field (a plain name, e.g. "Checks before closing a change") and `## In short`, `## You use it when` and `## Key points` sections. The page SHALL show them on the capability page, above How it works and the requirements, with the plain title in the tree and the spec name under it. A note without them SHALL show as today.

#### Scenario: Note for a first-time reader
- **GIVEN** the capability note for `quality-gates` has a title, In short, You use it when and Key points
- **WHEN** the page is built
- **THEN** the capability page shows the plain title with the spec name under it, then In short, You use it when, How it works and Key points, above the requirements

#### Scenario: Note without an intro
- **GIVEN** a capability note with only a Why section
- **WHEN** the page is built
- **THEN** the capability page shows the spec name as its title, as today

### Requirement: Scan lists notes without an intro
`docs.mjs scan` SHALL list capability notes that have no title or no In short section, and `/kit:docs` SHALL draft those sections in its usual way (shown in full, written only on a yes, one yes for a big batch).

#### Scenario: Note without a first-time-reader intro
- **GIVEN** `knowledge/docs/roadmap.md` has a Why section but no title and no In short
- **WHEN** the scan runs
- **THEN** that note is listed as missing its intro, and `/kit:docs` drafts the intro sections on a yes

### Requirement: Reports tab
The docs page SHALL have two tabs, Capabilities (today's content, unchanged) and Reports. The Reports tab SHALL list every kept `report.md` of active and archived changes, newest first, each showing its short sections with a switch to the detailed ones (per report and for all), its categories, and filters by category. Counted categories and confirmed ones SHALL look different. With no kept reports, the tab SHALL say how to make one (`/kit:report`).

#### Scenario: Short and detailed on the page
- **GIVEN** a kept detailed report
- **WHEN** the user opens the Reports tab
- **THEN** the report shows its short sections, and switching it to Detailed shows Decisions, Different from the plan, Review findings and Loose ends

#### Scenario: Filter by category
- **GIVEN** three kept reports, one of them with Migration
- **WHEN** the user picks the Migration filter
- **THEN** only that report is shown

#### Scenario: No reports yet
- **WHEN** a project with no kept reports builds the page
- **THEN** the Reports tab says no reports are kept yet and names `/kit:report`

### Requirement: Search on each tab
Each tab SHALL have its own search, run in the page with no network request. The Reports search SHALL match the report text, decisions and findings. The Capabilities search SHALL match capability names, titles, intro text and requirement names. Search and filters SHALL work together.

#### Scenario: Search a decision
- **GIVEN** a kept report whose decisions mention "dry run"
- **WHEN** the user types "dry run" in the Reports search
- **THEN** that report is shown and reports without the words are hidden

#### Scenario: Search a capability
- **WHEN** the user types "archive" in the Capabilities search
- **THEN** the tree shows only capabilities whose name, title, intro or requirement names contain "archive"

#### Scenario: Match only in the detailed part
- **GIVEN** a report shown short whose decisions mention "dry run"
- **WHEN** the user searches "dry run"
- **THEN** the report opens in Detailed, so the match is on screen

#### Scenario: Search and filter in the address
- **GIVEN** the Fix filter and the search "timeout"
- **WHEN** the user reloads the page or shares its address
- **THEN** the same filter and search are applied

#### Scenario: Keyboard shortcut
- **WHEN** the user presses / outside a text box
- **THEN** the search box of the open tab gets the focus

### Requirement: Reports and capabilities linked both ways
A report SHALL link to the page of each capability its change touched. A capability's history SHALL link each archived change that has a kept report to that report. Following either link SHALL switch to the right tab and show the target.

#### Scenario: From report to capability
- **GIVEN** a report whose change touched `skill-routing`
- **WHEN** the user clicks `skill-routing` on the report
- **THEN** the Capabilities tab opens on `skill-routing`

#### Scenario: From history to report
- **GIVEN** `skill-routing`'s history lists `openspec-2-migration`, which has a kept report
- **WHEN** the user clicks it
- **THEN** the Reports tab opens with that report in view

#### Scenario: Change without a report
- **GIVEN** a history entry for an archived change with no `report.md`
- **WHEN** the page is built
- **THEN** that entry shows as today, with no report link

#### Scenario: Following a link on a phone or with the keyboard
- **GIVEN** a narrow screen, or a keyboard user
- **WHEN** the user follows a link to a capability or a report
- **THEN** the page scrolls to it, past the capability list, and the focus moves to its heading

### Requirement: Pictures per feature

The docs page SHALL show, on each feature (spec) page, the pictures kept by the newest archived change that touched the spec and kept any, under "How it looks", each opening full size. It SHALL list the pictures of older touching changes as links, with the change name and date. A change's kept pictures SHALL belong to every spec its delta touched, with no question asked. The page SHALL link to the picture files rather than embed them. A feature with no kept pictures SHALL look as it did before.

#### Scenario: Newest pictures shown
- **GIVEN** two archived changes touched a spec, and both kept pictures
- **WHEN** the docs page is built
- **THEN** the feature shows the newer change's pictures, and links to the older change's pictures with its name and date

#### Scenario: Pictures belong to every touched spec
- **GIVEN** a change that touched two specs and kept one picture
- **WHEN** the docs page is built
- **THEN** both features show the picture

#### Scenario: No pictures
- **GIVEN** a spec whose changes kept no pictures
- **WHEN** the docs page is built
- **THEN** its page has no "How it looks" section and no empty space

#### Scenario: Change that touched no spec
- **GIVEN** an archived change that kept a picture and touched no spec
- **WHEN** the docs page is built
- **THEN** its picture is a link next to it under "Other archived changes"

#### Scenario: Other files in the pictures folder
- **GIVEN** a `pictures/` folder holding a note next to a picture
- **WHEN** the docs page is built
- **THEN** only the picture is shown
