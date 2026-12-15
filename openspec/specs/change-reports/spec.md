# change-reports Specification

## Purpose

Lets the user read what one change built, why, and what they should know, in a short or detailed report drafted from the change's own files, before or after it is archived, and keep it only when they want to.

## Requirements

### Requirement: Report drafted in the chat first
`/kit:report` SHALL draft the report of one change in its message and write nothing. The user SHALL then be able to ask for changes, say keep, or move on. The change is the one the user names, else the only active change, else the user is asked; an archived change is named by its name with or without the date prefix.

#### Scenario: Read before anything is written
- **GIVEN** an active change `a-api` with all tasks done and a passing verify report
- **WHEN** the user runs `/kit:report`
- **THEN** the report is shown in the message and no file is written

#### Scenario: User asks for a change
- **GIVEN** a drafted report
- **WHEN** the user says the second "you should know" point is wrong
- **THEN** the report is drafted again with that point corrected, and still nothing is written

#### Scenario: User says the work is wrong
- **GIVEN** a drafted report
- **WHEN** the user says a behavior in the work itself is wrong
- **THEN** the skill changes no code or plan, names the step to fix it (`/openspec-update-change` for the plan, `/openspec-apply-change` for the code), and offers to redraft the report after

#### Scenario: Two active changes, none named
- **GIVEN** active changes `a-api` and `b-ui`
- **WHEN** the user runs `/kit:report`
- **THEN** the user is asked which change, and no report is drafted until they answer

#### Scenario: Active and archived change with the same name
- **GIVEN** an active change `foo` and an archived `2026-11-01-foo`
- **WHEN** the user runs `/kit:report foo`
- **THEN** the report is about the active `foo`, and `/kit:report 2026-11-01-foo` reports on the archived one

### Requirement: Reports describe verified work
For an active change, `/kit:report` SHALL draft a report only when its verify report passes or is overridden. Otherwise it SHALL say why (no verify report, or the verify result) and name `/kit:verify`, and draft nothing. An archived change SHALL always get a report, with or without a verify report.

#### Scenario: Not verified yet
- **GIVEN** an active change with open tasks and no `verify.md`
- **WHEN** the user runs `/kit:report`
- **THEN** no report is drafted, and the message says the change isn't verified yet and names `/kit:verify`

#### Scenario: Verify failed
- **GIVEN** an active change whose verify report is `fail`
- **WHEN** the user runs `/kit:report`
- **THEN** no report is drafted, and the message names the failing result and `/kit:verify`

#### Scenario: Archived change without a verify report
- **GIVEN** an archived change with no `verify.md`
- **WHEN** the user runs `/kit:report` on it
- **THEN** the report is drafted and lists `verify.md` among the missing sources

#### Scenario: Keep refused before verify
- **GIVEN** an active change without a passing or overridden verify report
- **WHEN** a draft is kept
- **THEN** nothing is written, and the message names `/kit:verify`

### Requirement: Keep writes the report file
When the user says keep, the report SHALL be written to `report.md` in that change's folder, active or archived, and the page SHALL be rebuilt. A `report.md` that already exists SHALL be replaced only after the user says yes to replacing it. `/kit:report` SHALL NOT commit and SHALL NOT edit any other file of the change.

#### Scenario: Keep on an active change
- **WHEN** the user says keep on the report of `a-api`
- **THEN** `openspec/changes/a-api/report.md` is written, the page is rebuilt, and nothing is committed

#### Scenario: Report already kept
- **GIVEN** `a-api` already has a `report.md`
- **WHEN** the user says keep on a new draft
- **THEN** the user is asked whether to replace it, and the file changes only on a yes

#### Scenario: Kept report moves with the archive
- **GIVEN** `a-api` has a `report.md`
- **WHEN** the change is archived
- **THEN** the archived folder holds the same `report.md`

### Requirement: Reports are never required
No kit step SHALL require a report or remind the user to make one. The archive gate SHALL NOT look for `report.md`, and archiving without a report SHALL work as before.

#### Scenario: Just archive
- **GIVEN** a change with a passing verify report and no `report.md`
- **WHEN** the user archives it
- **THEN** the archive goes ahead and no report is mentioned

### Requirement: Short report
The short report SHALL have, in this order: What (one or two lines), Why (one or two lines), You should know (one or two points, including anything that differs from what the user asked for or would expect), Still open, How it was checked (one line), Capabilities touched, and the categories. It is the default mode.

#### Scenario: Default mode
- **WHEN** the user runs `/kit:report` without a mode
- **THEN** the short report is drafted, with those sections in that order

#### Scenario: Something differs from the plan
- **GIVEN** the change's design records a behavior added at verify that the proposal didn't plan
- **WHEN** the short report is drafted
- **THEN** that behavior is one of the "you should know" points

### Requirement: Detailed report
The detailed report SHALL have every section of the short one, then: Decisions (each as picked, instead of, downside), Different from the plan, Review findings (source, finding, outcome) and Loose ends. A section with nothing in it SHALL say so in one line.

#### Scenario: Detailed mode
- **WHEN** the user runs `/kit:report detailed`
- **THEN** the report has the short sections followed by Decisions, Different from the plan, Review findings and Loose ends

#### Scenario: No review findings
- **GIVEN** a change whose verify report recorded no findings
- **WHEN** the detailed report is drafted
- **THEN** Review findings says "None recorded."

### Requirement: Reports on archived changes
`/kit:report` SHALL work on an archived change in the same way, from the same files. When a source file is missing (for example `decisions.md` or `verify.md` in an older change), the report SHALL say which sources were missing and SHALL NOT invent their content.

#### Scenario: Older change without decisions
- **GIVEN** the archived change `2026-11-06-verify-test-timeout` has no `decisions.md`
- **WHEN** the user runs `/kit:report detailed verify-test-timeout`
- **THEN** the report is drafted and says it has no decision record from `/kit:ready`

### Requirement: Facts collected without the AI
The facts of a report SHALL be collected by a script, the same for the same files: the change's folder and date, the capabilities its delta specs touch, the count of added, modified, removed and renamed requirements, the verify result and reviews, review findings and their outcome, decisions and their answers, and the change's commits. The AI SHALL write only the prose, from these facts and the change's files.

#### Scenario: Counts from the delta specs
- **GIVEN** a change whose delta specs have 6 ADDED and 7 MODIFIED requirements across 9 capabilities
- **WHEN** the facts are collected
- **THEN** they list the 9 capabilities, Added 6 and Changed 7

#### Scenario: Change with no delta specs
- **GIVEN** a change marked `skip_specs: true`
- **WHEN** the facts are collected
- **THEN** no capabilities and no counts are listed, and the report says the change touched no spec

### Requirement: Report categories
Each report SHALL carry two kinds of category. Added, Changed, Removed and Renamed SHALL come from the counted facts. Feature, Fix, Migration, Breaking, Tool update, Security and Docs SHALL be named by the AI in the draft as suggestions; the user confirms or changes them before keep, and only confirmed ones are written.

#### Scenario: Suggested category corrected
- **GIVEN** a draft that suggests Feature
- **WHEN** the user says it is a Fix
- **THEN** the kept report carries Fix and not Feature

#### Scenario: Counted category that doesn't match the specs
- **GIVEN** a change whose delta specs add requirements and change none
- **WHEN** a draft lists Changed, or leaves out Added
- **THEN** keep refuses it and names the counted categories, Added

### Requirement: Report file format
`report.md` SHALL use fixed headings for each section, in the order of its mode, with a short front block naming the change, date, mode and categories, so the page can show it without the AI. A heading the page doesn't know SHALL be shown as plain text in place, never dropped.

#### Scenario: Hand edit kept
- **GIVEN** a kept `report.md` where the user added a section `## My notes`
- **WHEN** the page is rebuilt
- **THEN** the report on the page shows "My notes" with its text in the short view, even after a detailed section

#### Scenario: Section missing or out of order
- **GIVEN** a detailed draft without Review findings
- **WHEN** the user says keep
- **THEN** nothing is written, and the message names the missing section

#### Scenario: Text above the first section
- **GIVEN** a kept report with a line between the title and What, and a code block, a `###` subheading and two tables in one section
- **WHEN** the page is built
- **THEN** all of them show in place, with no Markdown symbols

### Requirement: Reports page without living docs
In a project that doesn't use the living docs, keeping a report SHALL build a reports-only page at `knowledge/reports/index.html` from the same template, with the Reports tab only, and SHALL NOT create `knowledge/docs/`. In a project that uses them, reports SHALL appear in the docs page's Reports tab.

#### Scenario: No living docs
- **GIVEN** a project with no `knowledge/docs/`
- **WHEN** the user keeps a report
- **THEN** `knowledge/reports/index.html` is built with that report, and `knowledge/docs/` still doesn't exist

#### Scenario: Living docs in use
- **GIVEN** a project with `knowledge/docs/`
- **WHEN** the user keeps a report
- **THEN** the docs page is rebuilt with the report in its Reports tab

#### Scenario: Docs adopted after reports
- **GIVEN** a project with `knowledge/reports/index.html` that now has `knowledge/docs/`
- **WHEN** the docs page is built
- **THEN** the reports are in its Reports tab, `knowledge/reports/index.html` is removed, and the build output says so

#### Scenario: A file of the user's at the reports page path
- **GIVEN** a `knowledge/reports/index.html` the kit didn't write
- **WHEN** the docs page is built
- **THEN** the file stays

#### Scenario: Reports page after an archive
- **GIVEN** a reports-only page built before the latest archive
- **WHEN** the user runs `/kit:next`
- **THEN** it says the reports page is older than the last archive and to ask `/kit:report` to rebuild it

### Requirement: Report visibility asked once
At the first "keep" of a report in a project without a `reports` setting in `.claude/kit.json`, the kit SHALL say whether the repo's GitHub remote is public, private or unknown, and ask once: commit reports with the project, or keep them local. It SHALL save the answer as `reports: commit` or `reports: local` and not ask again. Without `gh` or a GitHub remote the visibility is "unknown" and it SHALL still ask.

#### Scenario: Public repo, first keep
- **GIVEN** a project whose `origin` is a public GitHub repo, with no `reports` setting
- **WHEN** the user says keep on a report
- **THEN** the kit says the repo is public, so a committed report can be read by anyone, asks "commit reports or keep them local?", and saves the answer before writing the report

#### Scenario: Setting already saved
- **GIVEN** `.claude/kit.json` has `"reports": "commit"`
- **WHEN** the user keeps another report
- **THEN** the kit asks nothing about visibility

#### Scenario: No GitHub remote
- **GIVEN** a project with no remote
- **WHEN** the user keeps the first report
- **THEN** the kit says the visibility is unknown and asks the same question

#### Scenario: Draft refused first
- **GIVEN** a project with no `reports` setting and a draft with a category outside the fixed list
- **WHEN** the user says keep
- **THEN** the kit refuses the draft and names the category, and asks nothing about visibility until a draft it can keep comes back

### Requirement: Local reports stay out of git
With `reports: local`, the kit SHALL add `openspec/changes/**/report.md` and the local reports page to `.gitignore`, and the committed docs page SHALL carry no report text. The reports SHALL be shown on a local reports page (`knowledge/reports/index.html`), which is gitignored. Switching to `commit` later SHALL remove those `.gitignore` lines on the user's yes.

#### Scenario: Local reports in a project with living docs
- **GIVEN** `"reports": "local"` and a project with `knowledge/docs/`
- **WHEN** a report is kept and the pages are rebuilt
- **THEN** `git status` doesn't list the report, `knowledge/docs/index.html` has no Reports tab, and `knowledge/reports/index.html` shows the report and is gitignored

#### Scenario: Reports already in git
- **GIVEN** two reports are committed, and the user answers "keep them local"
- **WHEN** the kit saves the setting
- **THEN** it names the two reports, says they stay in the git history and on the remote, and offers to stop tracking them (`git rm --cached`); on a yes they are untracked and kept on disk, on a no they stay tracked
