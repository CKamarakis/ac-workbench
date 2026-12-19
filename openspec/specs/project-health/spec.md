# project-health Specification

## Purpose

`/kit:health` writes one page on the condition of the whole project: warning lights, trends from git, the files that change most, and on a yes an AI review of those files. The page is compared with the last one, so the user sees what got better or worse, and the fixes can go to loose ends.

## Requirements

### Requirement: Health check writes one page
`/kit:health` SHALL write `<knowledge>/health/<date>.md` and change no other file in the project. The page SHALL open with a one-line verdict, then the warning lights, trends, hotspots, the AI review when one ran, and what's next. A second run on the same day SHALL replace that day's page.

#### Scenario: First run
- **GIVEN** a project set up with the kit and no earlier health page
- **WHEN** the user runs `/kit:health` and declines the AI review
- **THEN** `<knowledge>/health/<date>.md` exists with a one-line verdict, the lights, trends and hotspots, says "first check", and `git status` shows only `.gitignore` and `.claude/kit.json` changed (the page itself is git-ignored)

#### Scenario: Not a git repository
- **GIVEN** a folder set up with the kit that isn't a git repository
- **WHEN** the user runs `/kit:health`
- **THEN** the page has the warning lights, and trends and hotspots say they need git

#### Scenario: Same day again
- **GIVEN** a health page from earlier today
- **WHEN** the check runs again
- **THEN** that page is replaced, also one named `<date>-<anything>.md`, and no second page for today exists

### Requirement: Warning lights
The page SHALL show each warning light as pass, fail or not set: tests, the smoke test, a dependency audit, the secrets hook, verify reports on archived changes, a size limit and a test time budget. A light that doesn't fit the project, or a limit the project hasn't set, SHALL show "not set" with the reason, never fail.

#### Scenario: Project without npm or limits
- **GIVEN** a project with no `package.json` and no limits set
- **WHEN** the check runs
- **THEN** tests, smoke test, dependency audit, size limit and test time budget show "not set" with a reason, and none shows fail

#### Scenario: Tests reused from verify
- **GIVEN** a passing verify report whose code fingerprint matches the code now
- **WHEN** the check runs
- **THEN** the tests light reuses that result without running the tests, and names the change it came from

#### Scenario: Audit turned off
- **GIVEN** `health.audit` set to false
- **WHEN** the check runs
- **THEN** the audit light shows "not set (turned off)" and nothing goes online

#### Scenario: Failing tests
- **GIVEN** a project whose `npm test` fails
- **WHEN** the check runs
- **THEN** the tests light shows fail, and the verdict line names it

#### Scenario: Limits set
- **GIVEN** a size limit and a test time budget set in `.claude/kit.json`
- **WHEN** a code file is longer than the limit, or the tests take longer than the budget
- **THEN** that light shows fail and names the file or the time

### Requirement: Trends from git and the kit's files
The page SHALL show growth, changes that came back and requirements rewritten 3 or more times, from git and the project's own files only. Growth SHALL be measured since the last release tag, else over 90 days, else from the first commit, and the page SHALL say which. A change SHALL count as "came back" only when, within 30 days of its archive, later commits rewrote or removed a share of the lines it added, not when they merely touched the same files. Commit messages SHALL NOT be used.

#### Scenario: No tags and short history
- **GIVEN** a repository with no tags and 40 days of history
- **WHEN** the check runs
- **THEN** growth is measured from the first commit and the page says so

#### Scenario: Same files are not enough
- **GIVEN** an archived change, and a later change within 30 days that edits the same files but none of its lines
- **WHEN** the check runs
- **THEN** the first change does not count as came back

#### Scenario: Lines rewritten
- **GIVEN** an archived change, and a later commit within 30 days that rewrites most of the lines it added
- **WHEN** the check runs
- **THEN** the change counts as came back, and the page names it

#### Scenario: Decisions that keep changing
- **GIVEN** a requirement modified by 3 archived changes
- **WHEN** the check runs
- **THEN** the page lists it with the count

### Requirement: Hotspots
The page SHALL list the 5 code files changed most in the last 90 days, weighted by their size, each with its commit count and line count. A hotspot whose change came back and that an active change names in its tasks or design SHALL be marked "time to refactor".

#### Scenario: Ranking
- **GIVEN** a file changed 40 times with 2,000 lines and one changed 60 times with 100 lines
- **WHEN** the check runs
- **THEN** the first ranks above the second

#### Scenario: Time to refactor
- **GIVEN** a hotspot touched by a change that came back, and an active change whose tasks name that file
- **WHEN** the check runs
- **THEN** the hotspot is marked "time to refactor"

### Requirement: Measured part is repeatable
The lights other than tests, smoke test and audit, the trends and the hotspots SHALL give the same result on the same commit. The measured part SHALL use no AI and no tokens.

#### Scenario: Two runs, one commit
- **GIVEN** a commit and no file changes
- **WHEN** the measured part runs twice
- **THEN** both give the same trends and hotspots

### Requirement: AI review on a yes
The AI review SHALL run only after the user says yes, once the kit has given a rough token estimate. A fresh read-only agent SHALL review the hotspots and the files the project's checks rely on, giving each "refactor now", "watch" or "leave alone" with `file:line`. Over about 50,000 lines of code it SHALL be split by area, one agent each. Each claimed bug SHALL be checked in the code first, and one that doesn't hold SHALL be left off the page.

#### Scenario: Declined
- **GIVEN** the token estimate is shown
- **WHEN** the user says no
- **THEN** no agent runs and the page says the AI review was skipped

#### Scenario: Large app
- **GIVEN** a project with about 60,000 lines of code in four top-level areas
- **WHEN** the estimate is shown
- **THEN** it says the review runs as five agents, one for each area and one for the rest of the project, and gives the larger estimate

#### Scenario: Claimed bug that doesn't hold
- **GIVEN** the review claims a bug that the code doesn't have
- **WHEN** the kit checks it
- **THEN** the claim is not written on the page

### Requirement: Review page content
The AI review section SHALL have quick wins and a "looks bad but is fine" list, and SHALL credit tech-debt-skill (MIT) for those ideas. On a re-run it SHALL mark each earlier finding resolved or still open, and new findings as new.

#### Scenario: Re-run
- **GIVEN** an earlier page with an AI review finding that has since been fixed
- **WHEN** the check runs again with the AI review
- **THEN** that finding is marked resolved, and a finding not on the earlier page is marked new

### Requirement: Compared with the last page
Each page SHALL save its measured numbers, and the next page SHALL say what got better or worse since the last one. With no earlier page it SHALL say "first check".

#### Scenario: Better and worse
- **GIVEN** an earlier page with 0 failing lights and 10 rewritten requirements
- **WHEN** the check runs and finds 1 failing light and 12 rewritten requirements
- **THEN** the page says both got worse, with the numbers

### Requirement: Pages stay local by default
Health pages SHALL be git-ignored by default, the way reports are. A setting in `.claude/kit.json` SHALL commit them instead. The kit SHALL collect no usage data, and code SHALL go only to the model the user already works with, only for the AI review, on a yes.

#### Scenario: Default
- **GIVEN** a project with no health setting
- **WHEN** the first page is written
- **THEN** `.gitignore` gets the health folder, and the setting is saved as local

#### Scenario: Committed
- **GIVEN** the setting says commit
- **WHEN** a page is written
- **THEN** the health folder is not git-ignored

### Requirement: Fixes offered as loose ends
After the page is written, the fixes worth doing SHALL be offered once as one list for `/kit:loose-ends`, and added only on a yes.

#### Scenario: Offered once
- **GIVEN** a page with two fixes worth doing
- **WHEN** the check ends
- **THEN** both are offered once as one list, and nothing is added without a yes

### Requirement: Next mentions an old check
`/kit:next` SHALL add one line saying a health check is due when the newest health page is more than 30 days old. It SHALL say nothing when there is no page.

#### Scenario: Old page
- **GIVEN** a newest health page 31 days old
- **WHEN** the user runs `/kit:next`
- **THEN** its answer includes one line suggesting `/kit:health`

#### Scenario: Never run
- **GIVEN** no health page
- **WHEN** the user runs `/kit:next`
- **THEN** nothing about the health check is said
