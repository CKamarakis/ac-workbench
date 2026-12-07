# Spec Delta

## ADDED Requirements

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
