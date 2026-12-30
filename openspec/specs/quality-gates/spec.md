# quality-gates Specification

## Purpose
Checks a change before it is closed, sized to the project: hard failures (failing tests, secrets, high-severity security findings) block, everything else is reported as advice the user decides on.

## Requirements

### Requirement: Verify a change
The verify step SHALL run for one OpenSpec change and SHALL write a report at `<change folder>/verify.md` that marks every result **HARD** or **ADVISORY** and gives an overall result: `pass`, `fail` or `overridden`.

#### Scenario: All green
- **WHEN** the policy's tests pass and the reviews record no high-severity finding
- **THEN** `verify.md` has result `pass`, and lists any advisory items

#### Scenario: Failing test
- **WHEN** a test command required by the policy exits non-zero
- **THEN** `verify.md` has result `fail`, with a HARD item naming the command and the end of its output

#### Scenario: Docs sync with open items
- **GIVEN** the tests pass, and the docs sync leaves one flagged item open
- **WHEN** verify finishes
- **THEN** the result is `pass`, and the advisory list shows the docs-sync summary and "1 decision still open"

#### Scenario: Earlier report from another tool
- **GIVEN** the change has a `verify.md` written by another tool
- **WHEN** verify runs
- **THEN** that file is renamed to `verify-earlier.md` unchanged, and the report lists it as an advisory item to read

#### Scenario: What the report holds
- **WHEN** verify writes `verify.md`
- **THEN** the report includes the date and the commit it ran at, and the test commands it ran and their result
- **AND** it includes the findings recorded from `/security-review` and `/code-review` on the change's files
- **AND** it includes the scenario-to-test check: the change's scenarios without a matching test
- **AND** when the change's safeguards include it, it includes the review against the spec and its findings
- **AND** it includes a docs-sync section: when the docs were last updated and the code commits since, the items proposed, written, declined or left out, and unplanned dependencies
- **AND** it includes the number of open decisions in the change's decision record, and the date of the oldest

#### Scenario: Where the tests and reviews come from
- **WHEN** verify runs
- **THEN** the test commands come from the project type's test policy (see the toolkit-registry requirement)
- **AND** the security and code reviews are run by the agent in the session, and their findings are recorded through the verify script, never typed into the report by hand

#### Scenario: Docs sync and open decisions are advisory
- **WHEN** the report lists the docs-sync section and the open decisions
- **THEN** both are ADVISORY

#### Scenario: Earlier report kept, never overwritten
- **GIVEN** the change already has a `verify.md` the kit didn't write
- **WHEN** verify runs
- **THEN** verify keeps it as `verify-earlier.md` instead of overwriting it, and lists it as an ADVISORY item

### Requirement: Hard failures and overrides
A failing required test command, a required test command that is missing (where the policy requires one), and a high-severity security finding SHALL be HARD, and everything else SHALL be ADVISORY. A HARD item SHALL block until it is fixed and verify passes on a re-run, or until the user overrides it.

#### Scenario: Override with a reason
- **WHEN** a high-severity finding is a known false positive and the user says to override it, with a reason
- **THEN** the report records the item, the reason and the date, and the result is `overridden`

#### Scenario: Advisory only
- **WHEN** the only items are changed files without tests
- **THEN** the result is `pass`, and the items are listed under advisory for the user to decide on

#### Scenario: Fixed HARD finding
- **GIVEN** a high-severity security finding made the result `fail`
- **WHEN** it is fixed, marked resolved with the commit, and verify runs again
- **THEN** the result is `pass` and the finding is listed under Resolved

#### Scenario: Medium finding on a high-risk change
- **GIVEN** the change's Safeguards choose medium security findings blocking
- **WHEN** the security review records a medium-severity finding
- **THEN** the finding is HARD and the result is `fail` until it is fixed or overridden

#### Scenario: What counts as advisory
- **WHEN** the items are changed files without tests, scenarios without tests, review comments, spec-review findings, lower-severity findings or browser checks
- **THEN** each of them is ADVISORY

#### Scenario: When medium findings block
- **WHEN** a dimension of the change is rated high
- **THEN** choosing medium security findings blocking in the change's Safeguards is recommended
- **AND** only when the Safeguards choose it does a medium-severity security finding become HARD

#### Scenario: Fixed review finding no longer counts
- **WHEN** a review finding is fixed
- **THEN** it is marked resolved with a note (for example the commit), so the re-run no longer counts it

#### Scenario: Only the user overrides
- **WHEN** a HARD item is open and the user hasn't said to override it
- **THEN** the agent doesn't override it on its own
- **AND** any override records the user's reason and the date in the report, and sets the result to `overridden`

### Requirement: Changed files without tests (advisory)
The verify step SHALL list source files changed by the change (against the commit the change started from, or the main branch) that have no matching test file by name, and that no test file changed in the same change names (an import or a path). This SHALL be advisory, and SHALL NOT require a coverage tool.

#### Scenario: New module without a test
- **WHEN** the change adds `src/lib/price.ts` and no `price.test.ts` or `price.spec.ts` exists or changed
- **THEN** the report lists `src/lib/price.ts` under advisory

#### Scenario: One changed test covers only what it names
- **GIVEN** a change that edits `src/x.test.ts`, which imports `./lib/other`
- **WHEN** the change also edits `src/lib/other.ts` and `src/lib/third.ts`, and neither has a test by name
- **THEN** the report lists `src/lib/third.ts` under advisory, and not `src/lib/other.ts`

### Requirement: Archive gate
In a kit project (one with `.claude/kit.json`), archiving a change with `openspec archive` SHALL be blocked when the change has no `verify.md` or its result is `fail`, and SHALL go ahead when the result is `pass` or `overridden`.

#### Scenario: Archive without verify
- **WHEN** the agent runs `openspec archive add-x` and `openspec/changes/add-x/verify.md` does not exist
- **THEN** the command is blocked, with the reason "run /kit:verify first"

#### Scenario: Archive after pass
- **WHEN** `verify.md` has result `pass`
- **THEN** the archive runs normally

#### Scenario: Archive with open decisions
- **GIVEN** `verify.md` has result `pass` and `decisions.md` has two open items, the oldest from 2026-10-12
- **WHEN** the agent runs `openspec archive add-x`
- **THEN** the archive runs, and the agent is told "2 decisions still open since 2026-10-12"

#### Scenario: Not a kit project
- **WHEN** the project has no `.claude/kit.json`
- **THEN** the gate lets every command through

#### Scenario: Archive after a failed verify
- **WHEN** `verify.md` has result `fail` and the agent runs `openspec archive`
- **THEN** the command is blocked, and the block tells the agent why and what to run

#### Scenario: Archive after an override
- **WHEN** `verify.md` has result `overridden`
- **THEN** the archive runs normally

#### Scenario: Open decisions never block
- **WHEN** the archive goes ahead and the change has open decisions
- **THEN** the gate tells the agent how many are open and since when, so it can tell the user
- **AND** the gate doesn't block for them

### Requirement: Opt-in pre-push tests
The verify skill SHALL offer, only when the user asks, to install a git pre-push hook in the project that runs the policy's required test command and stops the push when it fails. It SHALL NOT install it by default, and SHALL NOT overwrite an existing pre-push hook.

#### Scenario: User asks for pre-push
- **WHEN** the user asks to run tests before every push
- **THEN** a pre-push hook is installed that runs the required test command, and an existing hook is left untouched (the user is told)

### Requirement: Review owners
The registry SHALL make `/kit:verify` the owner of the `verify` phase and the built-in `/code-review` the owner of the `review` phase. The routing rules SHALL say to run `/kit:verify` before `/openspec-archive-change`, and the next-step suggestion SHALL suggest `/kit:verify` when all of a change's tasks are done and it has no passing report.

#### Scenario: Next step after tasks
- **WHEN** all tasks of the active change are done and it has no `verify.md`
- **THEN** the suggestion is `/kit:verify`, then `/openspec-archive-change`

### Requirement: Review status recorded
For each of the security review and the code review, the report SHALL record how it ran: `ran`, `substitute` (the built-in couldn't run and the agent reviewed the diff itself), `skipped`, or for the security review `not needed` (see "Security review only for risky changes"). `substitute`, `skipped` and `not needed` SHALL carry a note with the reason. A review that isn't recorded, or was skipped, SHALL appear as an advisory item, so a report never looks clean because a review silently didn't run.

#### Scenario: Built-in security review unavailable
- **WHEN** `/security-review` can't run in the environment, and the agent reviews the diff itself
- **THEN** the report shows the security review as `substitute` with the reason, and lists any findings the agent recorded

#### Scenario: Review never recorded
- **WHEN** verify has run but no security review was recorded, and the security review is needed
- **THEN** the report lists "security review not recorded (did it run?)" under advisory

### Requirement: On-demand browser check
The verify step SHALL run a browser check only when the user asks for one, and a browser check SHALL never make an item HARD.

#### Scenario: Default verify
- **WHEN** `/kit:verify` runs, the user did not ask for a browser check, and the change adds no page and no input handling
- **THEN** no browser check runs, and the report contains no browser-check item

#### Scenario: Browser check recommended
- **GIVEN** a web-ui project whose change adds an `onPointerDown` handler to a board component
- **WHEN** `/kit:verify` runs
- **THEN** no browser check runs, and the report has one ADVISORY item saying a browser check is worth it, naming the file and the handler

#### Scenario: Not a web-ui project
- **GIVEN** a project that isn't web-ui
- **WHEN** its change adds a key handler and `/kit:verify` runs
- **THEN** the report has no browser-check item

#### Scenario: Browser check on request
- **WHEN** the user asks for a browser check of the lightbox before a release
- **THEN** the agent logs in, exercises the lightbox, and the report shows a "Browser check" result with its issues as advisory items and the screenshot paths, and no recommendation item

#### Scenario: Issues never block
- **WHEN** the browser check finds an overlapping close button
- **THEN** the item is ADVISORY, and the verify result is unchanged by it

#### Scenario: When a browser check is worth recommending
- **GIVEN** a web-ui project
- **WHEN** the change adds a page or route file or new input handling (pointer, touch, key, wheel, gesture, paste, mouse, drag or drop handlers), and no browser check is recorded at the current commit
- **THEN** the report includes one ADVISORY item recommending a browser check and naming what it found

#### Scenario: Nothing to recommend
- **WHEN** none of those cases applies
- **THEN** a default verify lists no browser-check item

#### Scenario: User asks for a browser check
- **WHEN** the user asks for a browser check
- **THEN** the agent drives the running app with the browser tool (Playwright CLI) through the flows the change touches, including pages behind login
- **AND** it records the outcome in the report: one result (`pass` or `issues`), each issue found as an ADVISORY item, the screenshot paths, and the date

### Requirement: Docs page rebuild at archive
In a kit project, once a change has been archived, the kit SHALL tell the agent to end its reply by asking the user whether to close it now, and to run `/kit:close` itself on a yes. The message SHALL say that close rebuilds the docs page when the project has a `knowledge/docs/` folder. When OpenSpec's archive workflow offers the kit's close action, that SHALL count as the one question. It SHALL NOT block for this.

#### Scenario: Project with a docs page
- **GIVEN** `verify.md` has result `pass`, the project has `knowledge/docs/index.html`, and its OpenSpec config has no kit close action
- **WHEN** the agent runs `openspec archive add-x`
- **THEN** the archive runs, and then the agent is told to ask whether to close `add-x` now, and that close rebuilds the docs page

#### Scenario: Project without docs
- **GIVEN** the project has no `knowledge/docs/` folder and no kit close action
- **WHEN** the archive goes ahead
- **THEN** the agent is told to ask whether to close the change now, with no docs page step

#### Scenario: Close action configured
- **GIVEN** the project's `openspec/config.yaml` has the kit's `change.archive.completed` action
- **WHEN** the archive goes ahead
- **THEN** the agent is told that the archive workflow's own offer is the same question, so the user isn't asked twice

### Requirement: Fixed findings are resolved
After a review finding is fixed, the agent SHALL be able to mark it resolved with a short note (for example the commit that fixed it). A resolved finding SHALL move from the advisory list to a "Resolved" list in the report, with its note and date, and SHALL NOT count as open. Only advisory findings SHALL be resolvable this way; a HARD item still needs a passing re-run or an override. Resolving SHALL NOT be done for a finding the user decided to keep.

#### Scenario: Code finding fixed
- **GIVEN** a verify report with advisory finding C1
- **WHEN** C1 is fixed and the agent resolves it with the note "fixed in 76fbaaa"
- **THEN** the report lists C1 under Resolved with "fixed in 76fbaaa" and today's date, and no longer under advisory

#### Scenario: HARD item cannot be resolved
- **GIVEN** a failing required test listed as HARD
- **WHEN** the agent tries to resolve it
- **THEN** the command refuses and says a HARD item needs a passing re-run or the user's override

### Requirement: Scenario-to-test check
For every change, verify SHALL list each scenario in the change's delta specs and match it to a test. A scenario counts as tested when a test title contains its name as whole words, or the agent records the test that checks it. Each scenario with no test SHALL be listed as ADVISORY, by capability and scenario name. Scenarios that can't be tested automatically (for example the wording of a message the agent writes) MAY be recorded as checked by hand, with a note.

#### Scenario: Untested scenario
- **GIVEN** the change's delta spec has scenarios "Review due" and "Not due", and only "Review due" has a test
- **WHEN** verify runs
- **THEN** the report lists "tool-review: Not due" as a scenario without a test, under advisory

#### Scenario: Checked by hand
- **WHEN** the agent records a scenario as checked by hand, with a note
- **THEN** the report shows it as checked by hand with the note, not as missing

#### Scenario: Part of a longer word
- **GIVEN** a scenario "Cancel", and a test titled "cancellation fee is shown"
- **WHEN** verify runs
- **THEN** that test does not count for the scenario

#### Scenario: Title of a table test
- **GIVEN** a scenario "Cancel", and the only test is `describe.each(table)('Cancel: closes the dialog', ...)`
- **WHEN** verify runs
- **THEN** the scenario counts as tested by that file

#### Scenario: Quote in a title
- **GIVEN** a scenario "User's cart", and a test `test('user\'s cart is kept', ...)`
- **WHEN** verify runs
- **THEN** the scenario counts as tested by that file

### Requirement: Review against the spec
When the change's Safeguards include the review against the spec, verify SHALL run a read-only reviewer in a fresh context that reports where the built logic doesn't do what a requirement or scenario says, and its findings SHALL be ADVISORY.

#### Scenario: Logic differs from a scenario
- **GIVEN** a scenario says the reminder fires after 30 days, and the code compares with 3 days
- **WHEN** the review against the spec runs
- **THEN** the report lists a finding naming that scenario and the file

#### Scenario: Not chosen
- **WHEN** the change's Safeguards don't include the review against the spec
- **THEN** verify doesn't run it, and the report says it wasn't chosen

#### Scenario: What the reviewer gets and gives
- **WHEN** the review against the spec runs
- **THEN** the reviewer receives the change's delta specs, tasks and diff
- **AND** each finding names the scenario or requirement and the file
- **AND** the reviewer doesn't edit files

#### Scenario: Edge-case probes
- **WHEN** the change's Safeguards choose edge-case probes
- **THEN** the same reviewer also proposes them (inputs the scenarios don't name, such as empty, limits and bad input), listed as ADVISORY

### Requirement: User's OK before merge on high-risk changes
When the change's Safeguards choose it (recommended when a dimension is rated high), the report SHALL include an item "your OK before merge", which stays open until the user gives it and verify records it with the date. It SHALL NOT block the archive; it SHALL be shown at archive like an open decision. The question SHALL name what follows: the archive and each step close would ask about.

#### Scenario: OK recorded
- **GIVEN** a change whose Safeguards choose my OK before merge, and whose tests pass
- **WHEN** I give my OK and verify records it
- **THEN** the report shows the OK with its date

#### Scenario: OK names what follows
- **GIVEN** the change is built in a worktree and the project has a remote
- **WHEN** verify asks for my OK
- **THEN** the question names the archive, the merge, the push and the worktree removal

#### Scenario: Question changed since it was shown
- **GIVEN** the push target or the code changed after the question was shown
- **WHEN** the OK is recorded for the old question
- **THEN** nothing is recorded, and the new question is shown

### Requirement: UI review at verify
When the change's Safeguards include `ui-review`, verify SHALL run `/impeccable critique` and `/impeccable audit` on the UI the change touches, and record each finding in `verify.md` as ADVISORY.

#### Scenario: Chosen and run
- **GIVEN** the Safeguards include `ui-review`
- **WHEN** verify runs the UI review and it finds a low-contrast label
- **THEN** `verify.md` lists the finding as advisory with a link to the report in `.impeccable/critique/`, and the UI review shows as `ran`

#### Scenario: Chosen, not recorded
- **GIVEN** the Safeguards include `ui-review`
- **WHEN** verify finishes without the UI review recorded
- **THEN** the report lists "ui review not recorded" as advisory

#### Scenario: Design context missing
- **GIVEN** the Safeguards include `ui-review`, and the project has no `DESIGN.md`
- **WHEN** verify runs
- **THEN** the missing `DESIGN.md` is listed as advisory, and I'm offered `/impeccable document` before the review

#### Scenario: App can't run
- **GIVEN** the Safeguards include `ui-review`, and the app can't be started at verify
- **WHEN** the UI review runs
- **THEN** it reviews from the code and committed screenshots, and the report shows the UI review as `substitute` with the reason

#### Scenario: Impeccable not installed
- **GIVEN** the Safeguards include `ui-review`, and the project has no Impeccable installed
- **WHEN** verify reaches the UI review
- **THEN** I'm offered the project-scope install; on a no, the UI review is recorded as `skipped` with the reason

#### Scenario: UI review not chosen
- **WHEN** the Safeguards don't include `ui-review`
- **THEN** verify doesn't run it, and the report says it wasn't chosen

#### Scenario: Link to Impeccable's report
- **WHEN** Impeccable wrote its own report under `.impeccable/critique/`
- **THEN** the findings in `verify.md` link to it

#### Scenario: How the UI review ran
- **WHEN** verify records the UI review
- **THEN** the report records how it ran (`ran`, `substitute` or `skipped` with a note)

#### Scenario: Product or design context missing
- **GIVEN** the Safeguards include `ui-review`, and the project has no `PRODUCT.md` or no `DESIGN.md`
- **WHEN** verify runs
- **THEN** verify offers `/impeccable init` or `/impeccable document` before the review, and lists the missing file as advisory

### Requirement: Test command time limit
Verify SHALL stop a test command that runs longer than 15 minutes. A stopped command SHALL be reported as having run out of time, never as failed, with a message that says it is not a test failure and names the file to edit to raise the limit. It keeps the level a failure would have: HARD when the policy requires the command, ADVISORY when it is optional.

#### Scenario: Optional suite runs out of time
- **GIVEN** the policy marks `test:integration` optional
- **WHEN** `npm run test:integration` is still running after 15 minutes
- **THEN** verify stops it, the report's tests table shows `ran out after 15 min`, and an ADVISORY item says it is not a test failure and names the path of the `verify.mjs` file whose limit to edit, with the home folder shown as `~` (no username in a committed report)

#### Scenario: Required suite runs out of time
- **GIVEN** the policy marks `test` required
- **WHEN** `npm run test` is still running after 15 minutes
- **THEN** the item is HARD with the same ran-out message, and the result is `fail` until a re-run passes or the user overrides it

#### Scenario: Suite under the limit
- **WHEN** a test command finishes in 13.5 minutes and exits 0
- **THEN** it is reported as `pass`

#### Scenario: Real failure is unchanged
- **WHEN** a test command exits non-zero before the limit
- **THEN** it is reported as `fail (exit N)` with the end of its output, as today

### Requirement: Archive gate covers moving the folder
The archive gate SHALL treat as archiving a change, with the same rules as `openspec archive`: the archive skill's first step (`openspec instructions archive` for that change, run before any main spec is synced), and moving its folder from `openspec/changes/<name>` into `openspec/changes/archive/` (Bash `mv`, `git mv` or PowerShell `Move-Item`, also after a `cd` or split over lines). A move of anything else SHALL be let through.

#### Scenario: Archive skill moves the folder
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x`, by relative or absolute paths, or the PowerShell `Move-Item` of the same folder
- **THEN** the command is blocked with the reason "run /kit:verify first"; after a passing verify, the same move goes through

#### Scenario: Archive skill stopped before syncing specs
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `openspec instructions archive --change "add-x" --json`
- **THEN** the command is blocked with the reason "run /kit:verify first", so no main spec is synced

#### Scenario: Move after a cd, or over several lines
- **WHEN** the agent runs `cd openspec/changes && mv add-x archive/2026-11-28-add-x`, `mv -t openspec/changes/archive openspec/changes/add-x`, or a move split over lines with `\` or a backtick
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Separate commands
- **WHEN** the agent runs `mv a.txt b.txt && ls openspec/changes/add-x openspec/changes/archive`
- **THEN** the gate lets the command through

#### Scenario: Other moves
- **WHEN** the agent moves a file out of a change, renames one change folder to another, moves folders inside `archive/`, or runs `git mv` on other files
- **THEN** the gate lets the command through

#### Scenario: Archive by git mv
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `git mv openspec/changes/add-x openspec/changes/archive/2026-11-28-add-x`
- **THEN** it is gated like any other archive of `add-x`

### Requirement: Archive gate reads the session's project folder
The kit's hooks SHALL read the project the session is working in: the nearest folder at or above the session's current folder that holds `.claude/kit.json` or `openspec/`. When no such folder exists, they SHALL use the folder Claude Code was started in. A folder counts as a kit project when it holds `.claude/kit.json`, or when it lies inside the folder Claude Code was started in and that folder holds one.

#### Scenario: Archive from a worktree whose verify passed
- **GIVEN** a kit project started at `app/`, a session in its worktree `app/.claude/worktrees/add-x`, and a passing `verify.md` only in the worktree's `openspec/changes/add-x/`
- **WHEN** the agent runs `openspec archive add-x` from the worktree
- **THEN** the archive goes ahead

#### Scenario: Archive from a worktree without verify
- **GIVEN** the same worktree, where `openspec/changes/add-x/` has no `verify.md`, while the main checkout's copy has a passing one
- **WHEN** the agent runs `openspec archive add-x` from the worktree
- **THEN** the command is blocked with the reason "run /kit:verify first"

#### Scenario: Worktree without its own kit stamp
- **GIVEN** a worktree that has `openspec/` but no `.claude/kit.json`, of a project started at a folder that has one
- **WHEN** the agent archives a change without a verify report from the worktree
- **THEN** the gate blocks it, as in the main checkout

#### Scenario: Session in the main checkout
- **WHEN** the session's current folder is the project folder itself, or a folder inside it
- **THEN** the gate reads that project, as today

#### Scenario: Archive aimed at the main checkout
- **GIVEN** a session in the worktree `app/.claude/worktrees/add-x`, whose `add-x` passed verify, and `app/openspec/changes/add-x` without a `verify.md`
- **WHEN** the agent moves `app/openspec/changes/add-x` into `app/openspec/changes/archive/` by its full path, or runs `cd app && openspec archive add-x`
- **THEN** the gate checks the copy in `app/` and blocks the command

### Requirement: Quoted text of a printing command isn't an archive
The archive gate SHALL treat `openspec archive <name>` and `openspec instructions archive` as an archive wherever `openspec` runs in a command segment, also behind a prefix (`npx -y`, `env`), a wrapper shell (`bash -c`, `pwsh -Command`) or a subshell. The quoted text of a command that only prints or stores text (`echo`, `printf`, `Write-Output`, `git`, `gh`) SHALL NOT count. Segments SHALL be split only at separators outside quotes, with PowerShell's own quoting in PowerShell.

#### Scenario: Words in a commit message
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `git commit -m "notes: run openspec archive add-x later"`
- **THEN** the gate lets the command through

#### Scenario: Separator inside quotes
- **WHEN** the agent runs `echo "done; openspec archive add-x"`
- **THEN** the gate lets the command through

#### Scenario: Real archive after another command
- **WHEN** the agent runs `git status && openspec archive add-x --yes`, or the quoted CLI path `"$(npm prefix -g)/openspec" archive --yes add-x`
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Archive through a wrapper
- **WHEN** the agent runs `npx -y openspec archive add-x`, `bash -c "openspec archive add-x"`, `true & openspec archive add-x` or `echo $(openspec archive add-x)`
- **THEN** it is gated like any other archive of `add-x`

#### Scenario: Backslash before a quote in PowerShell
- **GIVEN** the PowerShell tool, where a backslash doesn't escape a quote
- **WHEN** the agent runs `Get-ChildItem "openspec\changes\"; openspec archive add-x`
- **THEN** it is gated like any other archive of `add-x`

### Requirement: Scenario name outside test titles
When a scenario's name appears in a test file only outside test titles (the text given to a `test`, `it` or `describe` call), verify SHALL show the scenario as `maybe`, with that file, and keep it listed under ADVISORY. The summary line SHALL count it with the scenarios that have a test and say how many of those are `maybe`.

#### Scenario: Name only in a comment
- **GIVEN** a scenario "Escape", and a test file whose only mention of "escape" is the comment "escape hatch for old browsers"
- **WHEN** verify runs
- **THEN** the scenario is shown as `maybe` with that file, under advisory, and the summary line reads "1 scenario(s): 1 with a test (1 maybe), 0 checked by hand, 0 without a test"

#### Scenario: Test inside a comment
- **GIVEN** a scenario "Escape", and a test file whose only mention is the commented-out line `// it('escape closes the menu')`
- **WHEN** verify runs
- **THEN** the scenario is shown as `maybe`, not as tested

### Requirement: Test in a touched file preferred
When several test files have a title that names a scenario, verify SHALL show one that the change touched.

#### Scenario: Touched file preferred
- **GIVEN** two test files with a title containing "Review due", one of them changed by the change
- **WHEN** verify runs
- **THEN** the report shows the changed file as the scenario's test

### Requirement: Archive gate notices code changed after verify
A verify run SHALL save a fingerprint of the project's code: its tracked and new files, without the plan, notes and tool settings (`openspec/`, the knowledge folder, `.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md`, `DESIGN.md`). The archive gate SHALL allow a passing report only while the code still matches it, committed or not, and otherwise block and name up to five changed files. A report without a fingerprint SHALL pass.

#### Scenario: Code edited after verify
- **GIVEN** a change whose verify report passed
- **WHEN** a source file is changed or added after it, committed or not, and the agent runs the archive
- **THEN** the archive is blocked with "code changed after /kit:verify", the file's name, and the advice to re-run `/kit:verify`

#### Scenario: Plan, notes and report edits after verify
- **GIVEN** a change whose verify report passed
- **WHEN** only those left-out files changed since, such as the verify report itself, a task tick, a note, the kit's settings or the UI review's design files, committed or not
- **THEN** the archive is allowed

#### Scenario: Verified before the code was committed
- **GIVEN** a change verified while its code was not committed yet
- **WHEN** the code and the report are committed, together or not, and the agent runs the archive
- **THEN** the archive is allowed

#### Scenario: Re-run clears it
- **GIVEN** an archive blocked because code changed after verify
- **WHEN** `/kit:verify` runs again and passes
- **THEN** the archive is allowed

#### Scenario: Kit project in a subfolder of a bigger repository
- **GIVEN** a kit project in a subfolder of a git repository, verified
- **WHEN** files outside that subfolder change and the agent runs the archive
- **THEN** the archive is allowed, and a change to the project's own code still blocks it

#### Scenario: Report from before this check
- **GIVEN** a passing report saved by a kit version without the fingerprint
- **WHEN** code changed after it and the agent runs the archive
- **THEN** the archive is allowed, as before

### Requirement: Design check at verify
When the UI review runs and the project has a DESIGN.md, verify SHALL also check for near-copies among the components the change added or changed, compared with the rest of the project, and for stale DESIGN.md file references. Each result SHALL be recorded in `verify.md` as ADVISORY with the UI review's findings. Hard-coded colours and spacing SHALL come from `/impeccable audit`, which the UI review already runs.

#### Scenario: New near-copy
- **GIVEN** the UI review runs, and the change added a swatch grid that shares its props with `color-grid.tsx`
- **WHEN** verify runs the design check
- **THEN** `verify.md` lists the pair as an advisory near-copy finding

#### Scenario: Stale reference
- **GIVEN** the UI review runs, and a DESIGN.md entry names a file the change deleted
- **WHEN** verify runs the design check
- **THEN** `verify.md` lists that entry as stale, advisory

#### Scenario: UI review dropped
- **GIVEN** a change that names UI files, and the user dropped `ui-review` from its Safeguards
- **WHEN** verify runs
- **THEN** the report says the design check didn't run because the UI review was dropped

#### Scenario: No DESIGN.md
- **GIVEN** the UI review runs and the project has no DESIGN.md
- **WHEN** verify runs
- **THEN** no design check runs, and the existing offer of `/impeccable document` stands

#### Scenario: Compacted DESIGN.md
- **GIVEN** the UI review runs, and Impeccable compacted DESIGN.md into its map
- **WHEN** verify runs the design check
- **THEN** it checks the entries and file references in `.impeccable/design-full.md`, not the map

### Requirement: Near-copies found at verify are sorted by the user
Verify SHALL ask the user to sort each near-copy it finds as same thing, variant or different, the same way as the first run, and write the answer to the same places (loose ends, or "Kept apart on purpose"). For a near-copy of something outside the change, it SHALL ask fix now or loose end, with loose end recommended. The design check SHALL never block the archive.

#### Scenario: Copy outside the change
- **GIVEN** verify finds the change's new component copies one the change didn't touch
- **WHEN** it asks
- **THEN** the choices are fix now or loose end, with loose end recommended

#### Scenario: Never blocks
- **GIVEN** the design check found three near-copies the user left unsorted
- **WHEN** verify writes its result
- **THEN** the result isn't `fail` because of them

### Requirement: Common scenario names need the full name or a touched test
The scenario-to-test check SHALL count a test title that has "<capability>: <scenario>" as naming the scenario in any test file. A title with only the bare scenario name SHALL count only in a test file the change touched. Elsewhere it SHALL be listed as unclear, for the agent to check.

#### Scenario: Common name in an untouched test
- **GIVEN** a scenario named "Keyboard" and an older test titled "keyboard opens on a phone" that the change didn't touch
- **WHEN** verify runs the scenario check
- **THEN** the scenario is listed as unclear, not as tested

### Requirement: Quoted text counts only when a shell runs it
The archive gate SHALL read a command's quoted text and heredoc bodies only when the command is a shell taking a script (`bash`, `sh` or `zsh` with `-c`, `powershell` or `pwsh` with `-Command`, `cmd /c`, `eval`, `Invoke-Expression`, or a heredoc fed to a shell). For every other command it SHALL read only the unquoted words and subshells.

#### Scenario: Archive named in a note
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `node loose-ends.mjs add --text "run openspec archive add-x later"`
- **THEN** the gate lets the command through

#### Scenario: Search and heredoc
- **WHEN** the agent runs `grep -rn "openspec archive add-x" .`, or writes a file with `cat > notes.md <<EOF` whose body says `openspec archive add-x`
- **THEN** the gate lets the command through

#### Scenario: Archive through a shell
- **WHEN** the agent runs `bash -c "openspec archive add-x"`, `pwsh -Command "openspec archive add-x"` or `bash <<EOF` with `openspec archive add-x` in its body
- **THEN** it is gated like any other archive of `add-x`

### Requirement: Recording while the tests run
`verify.mjs run` SHALL write the report before its first test command starts, with the result `running`. From then on, findings, review status, scenario links, the docs sync, resolves and the user's OK SHALL be recordable without waiting for the tests. A `running` report SHALL NOT count as passed.

#### Scenario: Finding recorded during the run
- **GIVEN** `verify.mjs run` has started and its tests are still running
- **WHEN** the agent records a code-review finding
- **THEN** it is recorded, with no "no report yet" error

#### Scenario: Run stopped half way
- **GIVEN** a verify run was stopped before its tests finished
- **WHEN** the archive gate or `/kit:next` reads the report
- **THEN** the result is `running`, the archive stays blocked, and the report says to run verify again

#### Scenario: No report and no run
- **GIVEN** the change has no report and no run has started
- **WHEN** the agent records a finding
- **THEN** it is refused with `no report yet: run "verify.mjs run" first`

#### Scenario: Second run while one is going
- **GIVEN** a verify run of the change is still going
- **WHEN** another verify run starts
- **THEN** it is refused, and the message names the run that is going

#### Scenario: Error after the tests
- **GIVEN** the tests finished, and verify then stopped with an error
- **WHEN** the report is read
- **THEN** it shows a blocking item that names the error, not a run that looks stopped

### Requirement: A finished run keeps what was recorded
When a run ends, it SHALL read the report again and keep everything recorded since it started (findings, review status, scenario links, docs sync, resolves, overrides, the user's OK, a browser check), and SHALL only replace what the run itself produces: the test results and the items it generates.

#### Scenario: Review recorded before the run ends
- **GIVEN** the UI review was recorded as `ran` while the tests were running
- **WHEN** the run ends
- **THEN** the report still shows the UI review as `ran`

#### Scenario: Later run keeps earlier reviews
- **GIVEN** a report with the security and code reviews recorded and one finding resolved
- **WHEN** verify runs again after a fix
- **THEN** the reviews and the resolved finding are still in the report

### Requirement: Tests reused on the same code
When the project's code is the same as at the last run (the code fingerprint matches), a new run SHALL keep the result of each script that passed, and SHALL run only the scripts that failed, ran out of time or never ran. The report SHALL say which results were reused and from which date. Everything else SHALL be refreshed. `--fresh` SHALL always run all the tests.

#### Scenario: Re-run only to refresh the report
- **GIVEN** the tests passed and only the docs sync was recorded since
- **WHEN** verify runs again
- **THEN** no test command runs, and the report says the test results were reused

#### Scenario: Code changed
- **GIVEN** a fix changed a source file after the last run
- **WHEN** verify runs again
- **THEN** all the test commands run

#### Scenario: Earlier run failed
- **GIVEN** one script failed or ran out of time on the last run, the others passed, and the code is the same
- **WHEN** verify runs again
- **THEN** only that script runs, and the others keep their results

#### Scenario: Report from another machine
- **GIVEN** a passing `verify.md` is committed on the branch, and the change was never verified on this machine
- **WHEN** verify runs
- **THEN** the tests run, because results are reused only from this machine's own record

### Requirement: Records that need no new run
Recording the docs sync SHALL refresh the open-decisions item in the report itself. Recording a scenario link SHALL refresh the scenario section. Neither SHALL need a new test run. A code-review finding recorded without a severity SHALL be recorded as `medium`, and the output SHALL say so.

#### Scenario: Docs sync leaves a decision open
- **GIVEN** a report with no open decisions
- **WHEN** the docs sync records one item as open and its summary is stored
- **THEN** the report lists "1 decision still open" without a new run

#### Scenario: Code finding without a severity
- **WHEN** the agent records a code finding with no `--severity`
- **THEN** it is recorded as `medium`, and the output says the default was used

### Requirement: Security review only for risky changes
Verify SHALL work out whether the security review is needed, from the change's files, the lines it adds and the Safeguards. When nothing risky is found, the run SHALL record the security review as `not needed`, with the reason. The user SHALL still be able to ask for it.

#### Scenario: Copy and layout change
- **GIVEN** a change edits only a component's text and styles, and has no Safeguards rating safety high
- **WHEN** verify runs
- **THEN** the security review is recorded as `not needed: no risky files, no new packages, no risky code`, and no advisory item asks for it

#### Scenario: Upload route changed
- **GIVEN** a change edits `app/api/upload/route.ts`
- **WHEN** verify runs
- **THEN** the security review is needed, and the report lists it as not recorded until it runs

#### Scenario: User asks anyway
- **GIVEN** the security review was recorded as `not needed`
- **WHEN** the user asks for it and it runs
- **THEN** the report records it as `ran`, with its findings

#### Scenario: Risky file names
- **WHEN** a change touches a file whose name or folder says login or sessions, permissions, stored data, uploads, an API route, middleware, env files, payments (`payment`, `billing`, `stripe`, `checkout`, `webhook`), browser security (`cookie`, `cors`, `csrf`, `jwt`, `crypto`, `security`) or admin pages
- **THEN** the security review is needed, and the reason names the files

#### Scenario: CI and deploy files
- **WHEN** a change touches a file in `.github/workflows/`, a `Dockerfile` or a `docker-compose` file
- **THEN** the security review is needed, and the reason names the files

#### Scenario: New package
- **GIVEN** a change adds a dependency to a `package.json`, in `dependencies`, `devDependencies`, `optionalDependencies` or `peerDependencies`
- **WHEN** verify runs
- **THEN** the security review is needed, and the reason names the new package
- **AND** a changed version of a package that was already there, or a new script, does not count

#### Scenario: Risky code in an ordinary file
- **GIVEN** a change adds a line with `child_process`, `execSync(`, `spawnSync(`, `eval(`, `new Function(`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML` or `document.write(` to a code file
- **WHEN** verify runs
- **THEN** the security review is needed, and the reason names the pattern and the file
- **AND** lines in test files, Markdown and the plan folders don't count, and neither do removed lines
- **AND** when git can't give the added lines, or a new file is too big to read, the reason says so and the review is needed

#### Scenario: Safety rated high
- **GIVEN** the Safeguards rate safety high
- **WHEN** verify runs
- **THEN** the security review is needed, whatever the files

### Requirement: Fix all checked before a re-run
When the user asks to fix all the findings of a verify round, every open finding and every loose end from that round SHALL be either fixed and resolved with a note, or kept with the user's reason. The verify script SHALL list the open findings by id, and the list SHALL be empty of unanswered items before verify runs again.

#### Scenario: One of four left
- **GIVEN** the user said "fix all" to four findings, and three are resolved
- **WHEN** the agent is about to run verify again
- **THEN** the open list shows the fourth, and the agent fixes it or names why it stays before the run

#### Scenario: Kept with a reason
- **GIVEN** the user decides one finding stays as it is
- **WHEN** it is kept with their reason
- **THEN** it leaves the open list, and the report shows it as kept with the reason

### Requirement: Type check, browser tests and build in verify
In a web-ui project, verify SHALL run the type check and the browser tests when the project has the script, and a failure SHALL be HARD. Lint SHALL run the same way, and a failure SHALL be ADVISORY. A missing script SHALL add no item.

#### Scenario: Type error
- **GIVEN** the project has a `typecheck` script and the change adds a type error
- **WHEN** verify runs
- **THEN** the result is `fail`, with a HARD item naming `typecheck`

#### Scenario: Lint warning
- **GIVEN** the project has a `lint` script that fails
- **WHEN** verify runs
- **THEN** the lint failure is advisory and the result can still be `pass`

#### Scenario: No browser test script
- **GIVEN** the project has no browser test script
- **WHEN** verify runs
- **THEN** no item is added for it

### Requirement: Build offered on risky changes
In a web-ui project with a `build` script, verify SHALL offer the build once when the change adds a dependency or touches config files or pages, and SHALL run it only on a yes, or when the user asks. A failed build SHALL be HARD.

#### Scenario: New dependency
- **GIVEN** the change adds a package to `package.json`
- **WHEN** verify runs
- **THEN** it offers the build once, naming the new package as the reason

#### Scenario: Component-only change
- **GIVEN** the change edits one component and nothing else
- **WHEN** verify runs
- **THEN** the build isn't offered and doesn't run

### Requirement: Components registered at verify
When the design check runs, verify SHALL list every component the change added or changed, including those `/kit:ready` didn't foresee, because by verify the components are in their final form. For each new component with no DESIGN.md entry and not kept local, it SHALL ask the user in one batch: register it or keep it local. Every result SHALL be advisory.

#### Scenario: Unplanned new component
- **GIVEN** a change that added `src/components/ui/chip.tsx` while building, which ready didn't name
- **WHEN** verify runs the design check
- **THEN** it lists the chip and asks: register it or keep it local

#### Scenario: Registered
- **GIVEN** the user answers register for the chip, in a project with the component page
- **WHEN** the answer is written
- **THEN** DESIGN.md gets a Chip entry naming its file, and a Chip story is added in this change

#### Scenario: Registered without a component page
- **GIVEN** the user answers register for the chip, in a project without the component page
- **WHEN** the answer is written
- **THEN** DESIGN.md gets a Chip entry naming its file, and no story is written

#### Scenario: Kept local
- **GIVEN** the user answers keep it local for the chip
- **WHEN** a later change edits the chip and verify runs
- **THEN** the chip is not asked about again

#### Scenario: Registered component changed
- **GIVEN** a change added a `size` option to the registered Button
- **WHEN** verify runs the design check
- **THEN** it reports whether the Buttons entry and its story show the new option, as advisory

#### Scenario: Story missing or asking for a missing section
- **GIVEN** a project with the component page, a DESIGN.md entry with no story, and a story asking for a section DESIGN.md no longer has
- **WHEN** verify runs the design check
- **THEN** it lists both, advisory

#### Scenario: Confirmed at ready but not registered
- **GIVEN** ready recorded the segmented control as to be registered, and the build added no DESIGN.md entry for it
- **WHEN** verify runs the design check
- **THEN** it lists the segmented control as not registered yet, advisory

### Requirement: Story tests at verify
When the project has the component page and the change added or changed UI files, verify SHALL run the story tests and report failures and accessibility warnings as advisory. They SHALL NOT block the archive.

#### Scenario: Font check fails
- **GIVEN** a change that broke the app's font in the component page
- **WHEN** verify runs
- **THEN** the report lists the failing font story test, advisory

#### Scenario: No component page
- **GIVEN** a project without the component page
- **WHEN** verify runs
- **THEN** no story tests run, and nothing about them is reported

### Requirement: Project paths left out of the code fingerprint
A project SHALL be able to list paths in `.claude/kit.json` under `verify.not_code` that the archive gate's code fingerprint leaves out, next to the kit's own list. Each entry is a folder, a file or a pattern. An entry that could reach outside the project or act as a git option SHALL be ignored, and the verify run SHALL name it.

#### Scenario: Project's own records after verify
- **GIVEN** `.claude/kit.json` has `"verify": { "not_code": ["evals/*/runs"] }`, and a change whose verify report passed
- **WHEN** an eval run writes `evals/design-system/runs/2026-12-23-default.json`, committed or not, and the agent runs the archive
- **THEN** the archive is allowed, and a change to `evals/design-system/cases.yaml` still blocks it

#### Scenario: Bad entry in the setting
- **GIVEN** `verify.not_code` lists `../outside`, `-x` or `:(top)`
- **WHEN** verify runs
- **THEN** the entry is ignored, the run names it, and every other file still counts as code

### Requirement: Close question only after a finished archive
The close message SHALL be sent only when the command moved the change from active to archived, however the command is written, and also when a later part of the same command failed.

#### Scenario: First step of the archive skill
- **WHEN** the agent runs `openspec instructions archive --change add-x` and `add-x` is still active
- **THEN** no close message is sent

#### Scenario: Archive failed
- **WHEN** `openspec archive add-x` fails and `add-x` stays active
- **THEN** no close message is sent

#### Scenario: Move written with variables
- **WHEN** the agent runs `mv "$ROOT" "$DIR/archive/2026-12-27-add-x"` and `add-x` is now archived
- **THEN** the agent is told to ask whether to close `add-x` now

#### Scenario: Archive worked, a later part of the command failed
- **WHEN** the agent runs `openspec archive add-x --yes && npm test`, `add-x` is archived and the tests fail
- **THEN** the agent is told to ask whether to close `add-x` now

#### Scenario: Merge back brings the archive in
- **GIVEN** `add-x` was archived in its worktree
- **WHEN** the agent merges that branch into the main checkout
- **THEN** no close message is sent

#### Scenario: Name with shell characters
- **GIVEN** a cloned project has a change folder whose name isn't plain lowercase letters, digits and hyphens
- **WHEN** it is archived
- **THEN** no close message is sent, so the name never reaches a command

#### Scenario: Reading the archive
- **WHEN** the agent lists or reads `openspec/changes/archive/2026-12-27-add-x`
- **THEN** no close message is sent

### Requirement: First failure stays visible
When a script failed or ran out of time first and then passed on the same code, the report SHALL say so on every run until the code changes, so a flaky test isn't hidden by a repeat.

#### Scenario: Passed on a repeat
- **GIVEN** a script failed on the last run and the code is the same
- **WHEN** verify runs again and the script passes
- **THEN** the report shows it as passed, and says it failed first and passed on a repeat on the same code

#### Scenario: Kept until the code changes
- **GIVEN** a script passed on a repeat
- **WHEN** verify runs again on the same code, with or without `--fresh`, and the script passes or is reused
- **THEN** the report still says it failed first

### Requirement: Another test run is named
Before it runs tests, verify SHALL say when another verify run is going in this project on this computer, and the user SHALL be offered to wait for it. Waiting SHALL end when the other run ends or stops, and after an hour at most. The report SHALL be there while it waits, so reviews can be recorded. Two runs that both wait SHALL start one after the other. A run that ended, was stopped or crashed SHALL NOT count.

#### Scenario: Second verify
- **GIVEN** verify is running the tests of `add-a`
- **WHEN** verify starts for `add-b` in another worktree
- **THEN** it names the run of `add-a` and offers to wait

#### Scenario: Waiting
- **GIVEN** the user chose to wait
- **WHEN** the run of `add-a` ends
- **THEN** the tests of `add-b` start

#### Scenario: Crashed run
- **GIVEN** the run of `add-a` crashed
- **WHEN** verify starts for `add-b`
- **THEN** it names no other run and doesn't wait
