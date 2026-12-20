# knowledge-capture Specification

## Purpose
Gives each project one plain-Markdown home for its context (notes, PRDs, assets), and lets the user capture a note by voice or text in seconds without any external service.

## Requirements

### Requirement: Knowledge folder layout
A project's knowledge folder SHALL default to `knowledge/` at the project root, and its location SHALL be configurable per project. It SHALL contain:
- `notes/`
- `prds/`
- `assets/`
- `archive/`

Notes MAY be grouped in topic subfolders under `notes/`. Kit skills SHALL read `notes/` recursively and SHALL NOT read anything under `archive/`.

#### Scenario: Default location
- **WHEN** a project has no knowledge location configured
- **THEN** the kit uses `knowledge/` at the project root

#### Scenario: Configured location
- **WHEN** a project configures its knowledge folder as `docs/knowledge`
- **THEN** capture, PRD and next-step skills all read and write under `docs/knowledge/`

#### Scenario: Topic folder included
- **WHEN** a note sits in `knowledge/notes/checkout/`
- **THEN** it is listed and shortlisted like a note at the top of `notes/`

#### Scenario: Archive ignored
- **WHEN** a note sits in `knowledge/archive/`
- **THEN** no kit skill lists, shortlists or reads it

### Requirement: Note format
Each note SHALL be one Markdown file named `<YYYY-MM-DD>-<slug>.md`, where the slug comes from the title. Its frontmatter SHALL include:
- `title` and `date` (required)
- `tags` (optional list)
- `source` (optional: `voice`, `text`, or a pointer such as a URL or a path)

Two notes with the same date and slug SHALL NOT overwrite each other. The second one gets a numeric suffix.

#### Scenario: Note written
- **WHEN** the user captures "Gift card purchase flow" on 2026-10-06
- **THEN** `knowledge/notes/2026-10-06-gift-card-purchase-flow.md` exists with that title and date in its frontmatter

#### Scenario: Name collision
- **WHEN** a note with the same date and slug already exists
- **THEN** the new note is saved with a suffix such as `-2`, and the existing note is unchanged

### Requirement: Capture a note
The capture skill SHALL save the user's text (typed, dictated with `/voice`, or pasted) as a note. If the user gives no title, the skill SHALL propose one from the content and use it only after the user confirms or edits it. When the user names a topic, the note SHALL go into that topic folder under `notes/`, which is created if missing. A pointer note (a URL or a path to content stored elsewhere) SHALL record the pointer in `source` and SHALL NOT copy the pointed-to content.

#### Scenario: Title proposed
- **WHEN** the user captures text without a title
- **THEN** the skill proposes a title, and writes the note only after the user confirms or edits it

#### Scenario: Topic named
- **WHEN** the user says "save this under checkout"
- **THEN** the note is written in `knowledge/notes/checkout/`

#### Scenario: Pointer note
- **WHEN** the user captures a Figma link with a one-line description
- **THEN** the note has the link as `source` and the description as its body, and nothing is downloaded

#### Scenario: Image attached
- **WHEN** the user provides an image file with a note
- **THEN** the image is stored under `knowledge/assets/`, and the note links to it with a relative path

### Requirement: Move and archive notes on request
The kit SHALL move or archive notes only when the user asks. Archived files SHALL go to `archive/` and SHALL NOT be deleted. Before a note that a PRD cites as a source is moved or archived, the kit SHALL tell the user which PRDs cite it. After the move, it SHALL update those PRDs' source paths so that no PRD points at a missing file.

#### Scenario: Archive an unused note
- **WHEN** the user asks to archive a note that no PRD cites
- **THEN** the note is moved to `knowledge/archive/`, and no other file changes

#### Scenario: Archive a cited note
- **WHEN** the user asks to archive a note that `prds/gift-cards.md` cites
- **THEN** the kit names that PRD before moving the note, and afterwards the PRD's sources point to the note's new path

#### Scenario: Nothing deleted
- **WHEN** any move or archive completes
- **THEN** every file that existed before still exists somewhere under the knowledge folder

### Requirement: Import a transcript file as a note
The capture skill SHALL import an existing `.txt` or `.md` file as a note when the user points to it, and SHALL write only after the user confirms. The text SHALL be kept unchanged: no rewording, no summarising.

#### Scenario: Transcript dropped into notes
- **WHEN** the user drops `knowledge/notes/call with anna.txt` and asks to import it, confirming the title "Call with Anna about gift cards"
- **THEN** `knowledge/notes/<date>-call-with-anna-about-gift-cards.md` exists with that title, the original text in its body, `source: call with anna.txt`, and the `.txt` file is gone

#### Scenario: File outside the knowledge folder
- **WHEN** the user imports `C:/Downloads/interview.txt`
- **THEN** a note is created with the file's text, and `C:/Downloads/interview.txt` still exists

#### Scenario: Text kept as is
- **WHEN** any file is imported
- **THEN** the note body, apart from line endings, is byte-identical to the file's text (minus any frontmatter it already had)

#### Scenario: Title and tags proposed
- **WHEN** the user points to a file to import
- **THEN** the capture skill proposes a title, and tags when the content clearly suggests them
- **AND** it writes the note only after the user confirms

#### Scenario: Standard name and frontmatter
- **WHEN** a file is imported
- **THEN** the note gets the standard name and frontmatter, with `source` recording where the file came from

#### Scenario: File already under notes
- **WHEN** the imported file already sits under `notes/`
- **THEN** the imported note replaces it, with the same text and a new name and frontmatter
- **AND** nothing else is left behind

#### Scenario: Original outside the knowledge folder kept
- **WHEN** the imported file is outside the knowledge folder
- **THEN** the original is left where it is

#### Scenario: Existing title and date kept
- **WHEN** an imported `.md` file already has a title or date in its frontmatter
- **THEN** the note keeps them unless the user changes them

### Requirement: Unimported files are reported
Listing the knowledge folder SHALL report `.txt` files under `notes/` (excluding `archive/`) as not imported yet. They are not notes until they are imported. When there are any, the capture skill SHALL offer to import them.

#### Scenario: Stray transcript reported
- **WHEN** `knowledge/notes/raw.txt` exists
- **THEN** the listing shows it as not imported, and it is not counted or shortlisted as a note
