# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
