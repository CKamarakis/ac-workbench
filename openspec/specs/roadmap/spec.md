# roadmap Specification

## Purpose
A dependable, optional project roadmap: a fixed layout of one file per milestone, a warn-only check that keeps it in good condition, and a `/kit:roadmap` skill that writes it at set moments and reports it back to the user, who alone decides order and scope.

## Requirements

### Requirement: Roadmap layout
A project's roadmap SHALL live in `<knowledge>/roadmaps/` as `roadmap.md`, one file per milestone under `milestones/`, a `done/` folder and the drift log (`drift/` and `drift-log.md`). Milestone IDs SHALL never be reused, and SHALL change only for a duplicate after a merge, on the user's yes. The order SHALL be kept in `roadmap.md`, separate from the IDs. A new milestone's place stays in its own file until the next reorder.

#### Scenario: Milestone file shape
- **GIVEN** a milestone "Acme proof" with ID `M12`
- **WHEN** it is written
- **THEN** `milestones/m12-acme-proof.md` has frontmatter `id: M12`, `title: Acme proof`, `status: planned`, a one-line goal and its task lines

#### Scenario: Reorder keeps IDs
- **GIVEN** the order `M12, M13`
- **WHEN** the user moves `M13` before `M12`
- **THEN** only the order list in `roadmap.md` changes (and any `after` or `before` field is removed), and both IDs and file names stay the same

#### Scenario: What roadmap.md holds
- **WHEN** `roadmap.md` is written
- **THEN** it holds the north star, principles, the milestone order as a list of IDs, Now, and Waiting on you

#### Scenario: What a milestone file holds
- **WHEN** a milestone is planned, active or paused
- **THEN** it has a file `milestones/<id>-<slug>.md` with frontmatter `id`, `title` and `status` (and an optional `checkpoint`, and `after` or `before` until the next reorder), a one-line goal, a task list, links to its notes, PRD and change, and at most one `Resume:` line under its Notes

#### Scenario: Task line shapes
- **WHEN** a task is written in a milestone file
- **THEN** it is a line `- [ ] T<n> <text>`, `- [x] T<n> <text>` or `- [x] T<n> <text> (done <YYYY-MM-DD>)`
- **AND** a dropped task is a line `- [-] T<n> <text> (dropped <YYYY-MM-DD>: <reason>)`

#### Scenario: Allowed statuses
- **WHEN** a milestone's status is set
- **THEN** it is one of `planned`, `active`, `paused`, `done`, `dropped`

#### Scenario: Finished milestones kept whole
- **WHEN** a milestone's status is `done` or `dropped`
- **THEN** its file goes in `done/`, kept whole

#### Scenario: Drift log entries
- **WHEN** a drift entry is recorded
- **THEN** a new file in `drift/` holds an entry with date, what, why, on-plan alternative, impact and decided by
- **AND** entries are only ever added

### Requirement: Roadmap is optional
A project without `<knowledge>/roadmaps/roadmap.md` SHALL work with every kit command as before. No command other than `/kit:roadmap` SHALL ask for or create a roadmap; the starter only mentions it.

#### Scenario: No roadmap
- **GIVEN** a project with no `knowledge/roadmaps/`
- **WHEN** the user runs `/kit:next`, `/kit:prd` or `/kit:verify`
- **THEN** none of them mentions or needs a roadmap

#### Scenario: Check without a roadmap
- **GIVEN** a project with no `knowledge/roadmaps/`
- **WHEN** the roadmap check or report runs
- **THEN** it says there is no roadmap here and that it's optional, and exits without an error

### Requirement: Roadmap check warns and never blocks
The roadmap check SHALL report findings in two groups, **broken** shown first and then **tidy-up**, and SHALL NOT block any step, including a release. Each finding SHALL name the file (and line where there is one) and the fix.

#### Scenario: Broken milestone
- **GIVEN** `milestones/m13-release-prep.md` has no `status`
- **WHEN** the check runs
- **THEN** it reports under broken "m13-release-prep.md: missing status" with the fix, and exits without blocking

#### Scenario: Long row
- **GIVEN** a line in `roadmap.md` of 420 characters
- **WHEN** the check runs
- **THEN** it reports under tidy-up the line number, its length and the 300-character limit

#### Scenario: Finished milestone not moved
- **GIVEN** `milestones/m11-harness-review.md` has `status: done`
- **WHEN** the check runs
- **THEN** it reports under tidy-up that the file should move to `done/`

#### Scenario: Waiting item names an unknown milestone
- **GIVEN** a Waiting-on-you item `- [M7] Who? (proposed 2026-10-17)` and no milestone `M7`
- **WHEN** the check runs
- **THEN** it reports under broken the line and "unknown milestone M7", with the fix

#### Scenario: Dropped task without its note
- **GIVEN** a milestone line `- [-] T2 typed by hand`, without a date and reason
- **WHEN** the check runs
- **THEN** it reports the line under broken with the fix to write it as `- [-] T<n> <text> (dropped <YYYY-MM-DD>: <reason>)` or use `drop-task`

#### Scenario: Text under Order
- **GIVEN** the line "This order is my priority list" under `## Order`
- **WHEN** the check runs
- **THEN** it reports the line under broken with the fix "move this text out of ## Order (for example under North star); Order holds only milestone IDs", not "write it as `- <ID>`"

#### Scenario: Broken roadmap headings
- **WHEN** `roadmap.md` is missing a `##` heading (North star, Principles, Order, Now, Waiting on you)
- **THEN** the check reports it under broken

#### Scenario: Broken milestone files
- **WHEN** a milestone file is missing `id`, `title` or `status`, has unreadable frontmatter or an unknown status, or two milestones share an ID
- **THEN** the check reports it under broken

#### Scenario: Broken order
- **WHEN** an order line isn't in the shape `- <ID>`, an ID in the order has no file, or a milestone file is missing from the order
- **THEN** the check reports it under broken

#### Scenario: Broken tasks
- **WHEN** a task line is in the wrong shape, a task number is used twice, or an `active` milestone has no tasks
- **THEN** the check reports it under broken

#### Scenario: Broken waiting item
- **WHEN** a Waiting-on-you item isn't in the shape `- [<ID>|general] <question> (proposed YYYY-MM-DD)`, or names an unknown milestone
- **THEN** the check reports it under broken

#### Scenario: Tidy-up findings
- **WHEN** `roadmap.md` is over 150 lines or has a line over 300 characters, Now is longer than 5 lines, a `done` or `dropped` milestone is still in `milestones/`, or Now is stale
- **THEN** the check reports it under tidy-up

#### Scenario: Roadmap in good condition
- **WHEN** the check finds nothing
- **THEN** it reports that the roadmap is in good condition

### Requirement: Stale Now and unplanned work
The check SHALL report Now as stale only when an OpenSpec change was archived, or a branch was merged into the current branch, after the last commit that changed `roadmap.md`: the moments Now should be updated. Ordinary commits SHALL NOT make Now stale. It SHALL list as unplanned work each active OpenSpec change that no milestone links to. Branches are not checked (decided 2026-10-17; revisit with parallel work).

#### Scenario: Archive after the last roadmap update
- **GIVEN** `roadmap.md` was last committed on 2026-10-14 and a change was archived on 2026-10-17
- **WHEN** the check runs
- **THEN** it reports under tidy-up that Now may be stale, naming the archived change and both dates

#### Scenario: Ordinary commits only
- **GIVEN** `roadmap.md` was last committed on 2026-10-14 and only ordinary commits came after it
- **WHEN** the check runs
- **THEN** it doesn't report Now as stale

#### Scenario: Branch not listed
- **GIVEN** an unmerged branch `kit-status` that no milestone links to
- **WHEN** the check runs
- **THEN** it doesn't list the branch as unplanned work

#### Scenario: Change with no milestone
- **GIVEN** an active change `kanban-board` that no milestone links to
- **WHEN** the check runs
- **THEN** it lists `kanban-board` as unplanned work and suggests linking it to a milestone or adding a drift entry

#### Scenario: Roadmap not committed yet
- **GIVEN** `roadmap.md` has no commit yet
- **WHEN** the check runs
- **THEN** it notes in plain words that it can't check whether Now is out of date until `roadmap.md` is committed

### Requirement: Waiting on you by relevance
Each pending decision in `roadmap.md` SHALL name the milestone it belongs to, or `general`, and the date it was proposed. The report SHALL show the decisions that matter now under **Blocking now** and the rest under **Later**, and SHALL NOT flag or sort decisions by age.

#### Scenario: No active milestone
- **GIVEN** the order `M12, M13, M14`, all `planned`, and decisions for `M12` and `M14`
- **WHEN** the user asks for the report
- **THEN** `M12` counts as current, its decision is under Blocking now, and the `M14` decision is counted under Later

#### Scenario: Decision answered
- **GIVEN** a pending decision for `M12a`
- **WHEN** the user answers it
- **THEN** it no longer appears in `roadmap.md`, and `drift-log.md` gains an entry with the date, the question, the answer and "user"

#### Scenario: Blocking now
- **GIVEN** the order `M12a, M12, M13`, `M12a` active, and decisions for `M12a` and `M13`
- **WHEN** the user asks for the report
- **THEN** the `M12a` decision is under Blocking now and the `M13` decision is counted under Later

#### Scenario: Reorder moves decisions
- **GIVEN** the same decisions
- **WHEN** the user moves `M13` right after `M12a`
- **THEN** the `M13` decision shows under Blocking now

#### Scenario: Old decision not flagged
- **GIVEN** a decision proposed 40 days ago for a later milestone
- **WHEN** the user asks for the report
- **THEN** it is counted under Later with its date, and nothing marks it as old

#### Scenario: Which milestone is current
- **WHEN** the report works out the current milestone
- **THEN** it is the first `active` one in the order or, when none is active, the first one in the order that is not `done` or `dropped`

#### Scenario: What goes under Blocking now and Later
- **WHEN** the report shows the pending decisions
- **THEN** Blocking now holds the decisions of the current milestone and of the next not-finished one after it, plus `general` ones
- **AND** all others are shown as a count under Later and listed in full in the report

#### Scenario: No decision is lost
- **WHEN** the user answers a decision
- **THEN** it leaves `roadmap.md`, and a drift-log entry records the date, the question, the answer and who decided

### Requirement: Roadmap skill writes only on a yes
`/kit:roadmap` SHALL create a roadmap, add a milestone, add tasks to it, start or pause one, finish or drop one, tick a task, add a drift entry, link notes, a PRD or a change, and update Now. Each write SHALL be shown first and applied only on the user's yes. Only the user SHALL change order or scope. After every write the skill SHALL run the check and show any broken finding with its fix.

#### Scenario: Create on a yes
- **GIVEN** a project with no roadmap
- **WHEN** the user runs `/kit:roadmap`
- **THEN** it offers to create `knowledge/roadmaps/` from the templates and writes nothing until the user says yes

#### Scenario: Add a milestone without notes
- **GIVEN** a roadmap
- **WHEN** the user names a goal that has no notes
- **THEN** after a yes, a milestone file with the next free ID, the title, status `planned` and a one-line goal is written and its place is written as `after` or `before` in that file, where the user says

#### Scenario: Add a milestone from notes
- **GIVEN** explored notes the user agrees are a goal
- **WHEN** the milestone is added
- **THEN** its file links to those notes

#### Scenario: Add a task
- **GIVEN** milestone `M1` with tasks `T1` and `T2`
- **WHEN** the user adds a task "Docs" and says yes
- **THEN** the file gains `- [ ] T3 Docs` after `T2`

#### Scenario: Finish a milestone
- **GIVEN** an active milestone with every task ticked
- **WHEN** the user confirms it is finished
- **THEN** its status becomes `done`, its file moves to `done/`, and the order keeps its ID

#### Scenario: Agent does not reorder
- **GIVEN** the agent thinks `M13` should come first
- **WHEN** it reports
- **THEN** it proposes the reorder with its reason and changes nothing without a yes

### Requirement: Links both ways
When a PRD or OpenSpec change is made for a milestone, the skill SHALL offer to add the link to the milestone file and a `Milestone: <id>` line to the PRD or the proposal. When a linked change is archived, the skill SHALL offer to tick the matching task and update Now.

#### Scenario: Change archived
- **GIVEN** milestone `M12a` with task `T1` linked to change `roadmap-structure`
- **WHEN** `roadmap-structure` is archived
- **THEN** the skill offers to tick `T1` and update Now

### Requirement: Roadmap report
On request, the skill SHALL show a short report: the milestones in order with ID, title, status and the tasks left (or "n of m done"), Now, and Waiting on you, with the current milestone marked.

#### Scenario: Report
- **GIVEN** a roadmap with `M12` planned and 1 of 5 tasks done
- **WHEN** the user asks for the report
- **THEN** the row shows `M12 · Acme proof · planned`, the four open tasks, and "1 of 5 done"

#### Scenario: Unplanned work in the report
- **GIVEN** an active change `kanban-board` that no milestone links to
- **WHEN** the user asks for the report
- **THEN** it ends with "Unplanned work: kanban-board"

#### Scenario: Loose ends pointer
- **GIVEN** 7 open loose ends, 2 of them important
- **WHEN** the user asks for the report
- **THEN** its last line is "Loose ends: 7 open (2 important): /kit:loose-ends"

#### Scenario: No open loose ends
- **WHEN** the project has no open loose ends
- **THEN** the report has no loose ends line

#### Scenario: Broken findings at the top
- **WHEN** the check has broken findings
- **THEN** they are listed at the top of the report

#### Scenario: Tidy-up and unplanned work lines
- **WHEN** there are tidy-up findings or unplanned work
- **THEN** after Waiting on you the report adds one line for tidy-up findings and one for unplanned work

#### Scenario: Loose ends stay out of the roadmap
- **WHEN** the project has open loose ends
- **THEN** the report ends with one line giving their count and pointing to `/kit:loose-ends`
- **AND** loose ends are not listed in the roadmap itself

### Requirement: Roadmap writes never lose the user's text
A roadmap write SHALL NOT drop or replace text the user wrote. Adding a milestone or changing the order SHALL keep every line under `## Order` that isn't a milestone ID, where it was. Answering a waiting decision SHALL require a non-empty answer; without one, the write SHALL fail with an error and change no file.

#### Scenario: A note under Order survives an add
- **GIVEN** `## Order` holds the line "This order is my priority list" above `- M1`
- **WHEN** a milestone is added
- **THEN** that line is still there, unchanged, and the order lists `M1` and the new ID; no `- null` line is written

#### Scenario: A note under Order survives a reorder
- **GIVEN** `## Order` holds a line of the user's text and the IDs `M1`, `M2`
- **WHEN** the order is changed to `M2`, `M1`
- **THEN** the user's line is kept and only the ID lines change

#### Scenario: Answer without an answer
- **GIVEN** a waiting decision "Pick a database engine"
- **WHEN** `answer` runs with `--match "database"` and no `--answer`
- **THEN** it fails with an error naming `--answer`, the decision stays under Waiting on you, and the drift log is unchanged

### Requirement: Drop or edit a task
A task SHALL be dropped or have its text edited only through the roadmap script and on the user's yes. A dropped task SHALL keep its number, read `- [-] T<n> <text> (dropped <YYYY-MM-DD>: <reason>)`, and count as neither done nor left. Ticking a dropped task SHALL fail; unticking it SHALL reopen it without the drop note. Adding or editing a task SHALL refuse text that starts with that task's own number.

#### Scenario: Drop a task
- **GIVEN** milestone `M12` with open tasks `T2` and `T4`
- **WHEN** `T4` is dropped with the reason "replaced by test A"
- **THEN** its line reads `- [-] T4 <text> (dropped <date>: replaced by test A)`, the report lists only `T2` as left, and the done count doesn't change

#### Scenario: Tick a dropped task
- **GIVEN** `T4` is dropped
- **WHEN** `T4` is ticked
- **THEN** it fails with an error saying `T4` is dropped, and the file is unchanged

#### Scenario: Edit a task's text
- **GIVEN** task `T1` reads "T1 PRD for the kit"
- **WHEN** its text is edited to "PRD for the kit"
- **THEN** the line reads `- [ ] T1 PRD for the kit` and its number and state are unchanged

#### Scenario: Task text with a number
- **GIVEN** milestone `M12`'s next task number is `T5`
- **WHEN** a task is added with the text "T5 Docs"
- **THEN** it fails with an error asking for the text without the number, and nothing is written
- **AND** the text "T3 stack spike" is added as `T5 T3 stack spike`

#### Scenario: Reopen a dropped task
- **GIVEN** `T4` was dropped by mistake
- **WHEN** `T4` is unticked
- **THEN** its line reads `- [ ] T4 <text>` without the drop note, and it counts as left again

### Requirement: Edit a milestone
A milestone's title and goal SHALL be changed only through the roadmap script and on the user's yes. The ID, file name, status, tasks, links and notes SHALL stay as they were. A changed title SHALL add a drift-log entry naming the old and the new title. An edit with neither a title nor a goal, or with an empty one, SHALL fail with an error and change no file.

#### Scenario: Rename keeps the ID
- **GIVEN** milestone `M4` "Board" with tasks `T1` to `T3` and a linked change
- **WHEN** its title is edited to "Feature A"
- **THEN** its frontmatter reads `id: M4`, `title: Feature A`, the file is still `milestones/m4-board.md`, its tasks and links are unchanged, and the drift log gains an entry "M4 renamed: Board -> Feature A"

#### Scenario: Goal only
- **GIVEN** milestone `M4`
- **WHEN** only its goal is edited
- **THEN** the one-line goal is replaced, the title is unchanged, and no drift entry is added

#### Scenario: Nothing to edit
- **WHEN** `edit` runs for `M4` with no `--title` and no `--goal`
- **THEN** it fails with an error naming both options, and no file changes

#### Scenario: Goal added when missing
- **GIVEN** milestone `M3` has no goal line, and a Notes line "talk to the designer"
- **WHEN** its goal is edited to "Ship X"
- **THEN** "Ship X" is added before the first heading, and the note is unchanged

### Requirement: Checkpoint on a milestone
A planned, active or paused milestone MAY carry one checkpoint, set and cleared through the roadmap script on the user's yes: after one of its tasks (the default form), or after a named OpenSpec change is archived. A checkpoint naming a task the milestone doesn't have, or a dropped task, SHALL fail with an error. The check SHALL report a checkpoint in the wrong shape under broken.

#### Scenario: After a task
- **GIVEN** milestone `M4` with tasks `T1` to `T5`
- **WHEN** a checkpoint is set after `T3`
- **THEN** `M4` records the checkpoint after `T3`, and the report shows it on the `M4` row

#### Scenario: After an archive
- **GIVEN** milestone `M4` linked to change `a-editor`
- **WHEN** a checkpoint is set after `a-editor` is archived
- **THEN** `M4` records the checkpoint after that archive

#### Scenario: Unknown task
- **WHEN** a checkpoint is set on `M4` after `T9`, which `M4` doesn't have
- **THEN** it fails with an error, and no file changes

#### Scenario: After a task already done
- **GIVEN** milestone `M4` with `T3` already ticked
- **WHEN** a checkpoint is set after `T3`
- **THEN** it is recorded and counts as reached at once, so the report shows it as reached

### Requirement: Checkpoint reached
A checkpoint SHALL count as reached when its task is ticked, or its change is archived. Ticking that task, the check and the report SHALL then say the checkpoint is reached. The report SHALL show every active or paused milestone side by side, each with the number and text of its last done task (see Tick date), its next open task, and its resume note. Reaching a checkpoint SHALL NOT block any step, change any status, or switch on its own.

#### Scenario: Tick reaches it
- **GIVEN** `M4` "Feature A" active with a checkpoint after `T3`, and `M1` "Feature B v1" paused with `T2` done and `T3` open
- **WHEN** `T3` of `M4` is ticked
- **THEN** the tick output says the `M4` checkpoint is reached, and shows `M4` with `T3 <text>` as last done and `T4 <text>` as next, and `M1` with `T2 <text>` and `T3 <text>`
- **AND** both milestones keep their status

#### Scenario: Archive reaches it
- **GIVEN** `M4` has a checkpoint after change `a-editor` is archived
- **WHEN** `a-editor` is archived and the check runs
- **THEN** it reports the `M4` checkpoint as reached, without blocking

#### Scenario: No other track
- **GIVEN** `M4` reaches its checkpoint and no other milestone is active or paused
- **WHEN** the report runs
- **THEN** it shows `M4` alone with its last and next task, and names the next planned milestone in the order as the other choice

### Requirement: Continue or switch at a checkpoint
When a checkpoint is reached, `/kit:roadmap` SHALL ask the user once: continue this milestone, or switch to another active, paused or planned one, showing the side-by-side view first. The user's answer SHALL add a drift-log entry with the date, the checkpoint, the choice and the reason, and SHALL clear the checkpoint. Without an answer nothing SHALL change; the checkpoint stays reached.

#### Scenario: Continue
- **GIVEN** the `M4` checkpoint is reached
- **WHEN** the user chooses to continue `M4`
- **THEN** the drift log gains "Checkpoint M4 after T3: continued M4" with the reason, the checkpoint is cleared, and both statuses are unchanged

#### Scenario: Switch
- **GIVEN** the `M4` checkpoint is reached and `M1` is paused
- **WHEN** the user chooses to switch to `M1`
- **THEN** `M4` becomes `paused`, `M1` becomes `active`, the drift log gains "Checkpoint M4 after T3: switched to M1" with the reason, the checkpoint is cleared, and Now is offered for an update

#### Scenario: No answer yet
- **GIVEN** the `M4` checkpoint is reached
- **WHEN** the user moves on without answering
- **THEN** no file changes, and the next report still says it is reached

#### Scenario: Switch to a finished or the same milestone
- **GIVEN** the `M4` checkpoint is reached, `M2` is `done` and `M3` is `dropped`
- **WHEN** the answer is a switch to `M2`, `M3` or `M4`
- **THEN** it fails with an error naming the milestone and why, and no file changes

#### Scenario: Next checkpoint offered after continue
- **GIVEN** the user chose to continue `M4`, which has `T4` and `T5` open
- **WHEN** the answer is written
- **THEN** `/kit:roadmap` offers once, skippably, to set the next checkpoint on `M4`, and sets it only on a yes

#### Scenario: Refused before writing
- **GIVEN** the `M4` checkpoint is reached
- **WHEN** the answer switches to a milestone with no tasks, answers a checkpoint on a `done` or `dropped` milestone, or gives a resume note with continue
- **THEN** it fails with an error saying why, and no file changes

#### Scenario: Switch from a planned milestone
- **GIVEN** planned `M5`'s checkpoint after the archive of `a-api` is reached
- **WHEN** the user switches to `M6`
- **THEN** `M5` stays `planned`, `M6` becomes `active`, and the checkpoint is cleared

### Requirement: Tick date
Ticking a task SHALL record the date it was done, as `- [x] T<n> <text> (done <YYYY-MM-DD>)`. Unticking SHALL remove the date. Editing a done task's text SHALL keep its date. A milestone's last done task SHALL be the done task with the latest date, the highest number among tasks with that date, and among undated done tasks only when none has a date. The date SHALL NOT count as part of the task's text.

#### Scenario: Tick writes the date
- **GIVEN** `M4` task `T3` "List view" is open
- **WHEN** `T3` is ticked on 2026-11-20
- **THEN** its line reads `- [x] T3 List view (done 2026-11-20)`

#### Scenario: Last done by date, not number
- **GIVEN** `M4` has `T5` done on 2026-11-10 and `T3` done on 2026-11-20
- **WHEN** the report shows `M4`'s track
- **THEN** its last done task is `T3 List view`

#### Scenario: Older roadmap without dates
- **GIVEN** `M1` has `T1` and `T2` ticked before this change, with no dates
- **WHEN** the report shows `M1`'s track
- **THEN** its last done task is `T2`, and the check reports nothing about the missing dates

#### Scenario: Untick removes the date
- **GIVEN** `T3` reads `- [x] T3 List view (done 2026-11-20)`
- **WHEN** `T3` is unticked
- **THEN** its line reads `- [ ] T3 List view`

#### Scenario: Tick a done task again
- **GIVEN** `T1` is done
- **WHEN** `T1` is ticked again
- **THEN** its line is unchanged, and no checkpoint question is shown

#### Scenario: Date in another shape
- **WHEN** `tick --date 17/11/2026` runs
- **THEN** it fails with an error asking for YYYY-MM-DD, and nothing is written

### Requirement: Resume note when switching away
When the user pauses a milestone, or switches away from it, `/kit:roadmap` SHALL offer a one-line resume note drafted from the milestone's last done task, its next open task and any open linked change, each task named by number and text. The user SHALL be able to keep, correct or skip it. A kept note SHALL be the milestone's only `Resume:` line under its Notes, replacing an older one.

#### Scenario: Drafted note kept
- **GIVEN** `M4` with `T3` done, `T4` open and the open change `a-api`
- **WHEN** the user switches away from `M4` and keeps the draft
- **THEN** `M4`'s Notes hold one line `Resume: stopped after T3 <text>; next T4 <text>; open change a-api`

#### Scenario: Note skipped
- **WHEN** the user skips the note
- **THEN** the milestone is paused and its Notes are unchanged

#### Scenario: Older note replaced
- **GIVEN** `M1` holds a `Resume:` line from an earlier switch
- **WHEN** a new note is kept for `M1`
- **THEN** `M1` holds only the new `Resume:` line

### Requirement: More than two active milestones
When more than two milestones are `active`, the check and the report SHALL add one tidy-up line naming them and saying that more than two tracks in flight is a lot to switch between. It SHALL NOT block, and starting a third milestone SHALL still succeed.

#### Scenario: Third active milestone
- **GIVEN** `M1` and `M4` are active
- **WHEN** `M5` is started
- **THEN** `M5` becomes active, and the check reports one tidy-up line naming `M1`, `M4` and `M5`

### Requirement: Session track
The roadmap helper SHALL keep a per-worktree session track (a milestone ID or an open explore slug) in `<git-dir>/kit-track`, set with `track --set <ID>`, cleared with `track --clear`, and shown with `track`. A track is found from `--track`, then the remembered file, then a milestone whose `branches` or `changes` link names the current branch, then the only active milestone.

#### Scenario: Set and show the track
- **WHEN** the user runs `roadmap.mjs track --set M28` in a worktree
- **THEN** `roadmap.mjs track` in that worktree prints M28 and its source "remembered", and nothing under the project's tracked files changes

#### Scenario: Track from the branch
- **WHEN** no track is remembered and the current branch is listed in M21's `branches` link
- **THEN** the track is M21 with source "branch"

#### Scenario: Unknown milestone refused
- **WHEN** the user runs `track --set M99` and M99 is neither a milestone nor an open explore
- **THEN** it prints an error and remembers nothing

### Requirement: Off-track notes and a Now line per milestone
The helper SHALL add a dated off-track line with `note --id <ID> --text <t>` and set one `Now:` line with `now --id <ID> --text <t>`, both under the milestone's `## Notes`, changing no other file. The report SHALL list each open milestone's `Now:` line under Now.

#### Scenario: Off-track note
- **WHEN** an agent on M28 fixes an unrelated bug and runs `note --id M28 --text "fixed the login typo"`
- **THEN** M28's file gains `- <date> fixed the login typo` under Notes and roadmap.md is unchanged

#### Scenario: Now per track
- **WHEN** `now --id M28 --text "T2 under way"` runs
- **THEN** M28's file has one `Now: T2 under way` line and the report shows `M28: T2 under way` under Now

### Requirement: Drift log merges cleanly
Each new drift entry SHALL be written as its own file in `roadmaps/drift/`, named by its date, a time and a short random part, holding the same row `drift-log.md` would hold. Rows already in `drift-log.md` SHALL stay there, and every reader SHALL read both as one log in date order. The helper SHALL keep `roadmaps/.gitattributes` with `drift-log.md merge=union` for the old file.

#### Scenario: Two branches add drift rows
- **WHEN** two branches each add a drift entry and are merged, locally or through a GitHub pull request
- **THEN** git keeps both entries without a conflict

#### Scenario: Old rows kept
- **GIVEN** a project whose `drift-log.md` holds 40 rows
- **WHEN** the kit adds a drift entry
- **THEN** `drift-log.md` is unchanged, the entry is a new file in `roadmaps/drift/`, and the report and check read all 41

### Requirement: Resume note cleared when active again
When a milestone becomes `active` again, by a status change or a checkpoint answer that switches to it, every `Resume:` line under its Notes SHALL be removed, and the command SHALL print the removed note once. Every other line SHALL stay as it was, a `Resume:` line in another section or inside a comment included. Pausing a milestone SHALL keep its note.

#### Scenario: Note cleared by a status change
- **GIVEN** paused `M4` whose Notes hold `Resume: stopped after T3 List view` and the line `My own note.`, and a `Resume:` line in its Log section
- **WHEN** `M4` is set to `active`
- **THEN** `M4` has no `Resume:` line under Notes
- **AND** the command prints `where it stopped (note removed): stopped after T3 List view`
- **AND** `My own note.` and the `Resume:` line in its Log section stay

#### Scenario: Note cleared by a switch
- **GIVEN** paused `M4` with a `Resume:` line under Notes, and a reached checkpoint on `M1`
- **WHEN** the checkpoint answer switches to `M4`
- **THEN** `M4` is active and has no `Resume:` line under Notes

#### Scenario: Note kept when paused
- **GIVEN** active `M4` with a `Resume:` line under Notes
- **WHEN** `M4` is set to `paused`
- **THEN** the `Resume:` line stays

### Requirement: Duplicate milestone ID after a merge
`roadmap.mjs check` SHALL name two milestone files with the same ID as a finding, with both titles. On the user's yes, `renumber --id <ID> --file <path>` SHALL give the milestone added later on the main branch the next free ID: its frontmatter, file name and `## Order` line change, and its Notes get `was <old ID>`. Nothing else SHALL change, and nothing SHALL be renumbered without the yes.

#### Scenario: Two branches add a milestone
- **GIVEN** Alice and Bob each add a milestone on their own branch from a main whose highest ID is `M31`, so both get `M32`
- **WHEN** both branches are merged and the user runs the check
- **THEN** the check names `M32` twice with both titles and offers to renumber the one added later

#### Scenario: Renumbered on a yes
- **GIVEN** the clash above, with Bob's milestone added later on main
- **WHEN** the user says yes
- **THEN** Bob's milestone is `M33` with a `was M32` note, in its file name, frontmatter and Order line, and Alice's stays `M32`

#### Scenario: Main merged into the branch before the push
- **GIVEN** Alice's `M32` is on main, and Bob merges main into his branch and pushes it to main with his own `M32`
- **WHEN** the user says yes to renumbering
- **THEN** Bob's milestone gets the next free ID and Alice's keeps `M32`

#### Scenario: Finished before the renumber
- **GIVEN** the clash above, and Alice's `M32` is finished and moved to `done/` before anyone renumbers
- **WHEN** the user says yes to renumbering
- **THEN** Bob's milestone still gets the next free ID: a move to `done/` is not an arrival

#### Scenario: Other milestones still name the old ID
- **GIVEN** Carol's milestone has `after: M32`
- **WHEN** Bob's `M32` is renumbered
- **THEN** the result names Carol's file with its `after: M32`, and changes nothing in it

### Requirement: Adding a milestone leaves roadmap.md alone
`add` SHALL write only the new milestone's file, with its place as `after: <ID>` or `before: <ID>` in its frontmatter (`after` the last milestone when none is given), and SHALL NOT change `roadmap.md`. Every reader SHALL place a milestone that isn't in `## Order` by that field, and two placed at the same spot in ID order. `order` SHALL write the full list into `## Order` and remove every `after` and `before` field.

#### Scenario: Two people add a milestone
- **GIVEN** Alice and Bob each add a milestone after `M31` on their own branch
- **WHEN** both branches are merged
- **THEN** git reports no conflict, and the report lists `M31`, then both new milestones in ID order

#### Scenario: Reorder writes the full order
- **GIVEN** two milestones placed by `after: M31`
- **WHEN** the user reorders the roadmap
- **THEN** `## Order` lists every milestone and no milestone file keeps an `after` or `before` field

#### Scenario: Unknown place
- **GIVEN** a new milestone's file says `after: M99`, and no milestone `M99` exists
- **WHEN** the user runs the report or the check
- **THEN** the milestone is listed last, and the check names `M99` as unknown

#### Scenario: Two people reorder at once
- **GIVEN** Alice and Bob each reorder milestones differently on their own branch
- **WHEN** both branches are merged
- **THEN** git reports a conflict in `## Order`: two people chose different orders, and a person settles it
