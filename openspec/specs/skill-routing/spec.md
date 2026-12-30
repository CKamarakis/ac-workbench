# skill-routing Specification

## Purpose
Makes it predictable which tool or skill handles each phase of work, so overlapping tools don't compete, and tells the user what to do next without memorising hundreds of skills.

## Requirements

### Requirement: Lane map derived from registry
The kit SHALL produce a lane map (each workflow phase to exactly one owning tool) from the registry's phase ownership data, among entries with status `adopted` or `trial`. For each phase it SHALL show the skill or command to use, when the registry records one.

#### Scenario: Complete lane map
- **WHEN** the lane map is generated from a valid registry
- **THEN** every defined phase shows exactly one owner, or is marked unowned or as a conflict

#### Scenario: Deferring tool shown as alternative
- **WHEN** OpenSpec (adopted) and a trial tool both claim phase `build`, and the trial tool lists OpenSpec under `overlaps`
- **THEN** OpenSpec owns `build` with its recorded skill, and the trial tool is shown as the alternative for `build`

#### Scenario: Tie reported as conflict
- **WHEN** two adopted tools claim the same phase and neither lists the other under `overlaps`
- **THEN** the lane map shows that phase as a conflict naming both tools, with no owner

#### Scenario: Unowned phase
- **WHEN** no tool claims a phase
- **THEN** the lane map lists that phase as unowned

#### Scenario: How the owner is chosen
- **WHEN** more than one tool claims a phase
- **THEN** a tool that lists another claimant of the phase under `overlaps` defers to it, and is shown as an alternative for that phase
- **AND** among the remaining claimants, an `adopted` tool wins over a `trial` tool
- **AND** if more than one claimant still remains, the phase is shown as a conflict naming those tools, and no owner is guessed

#### Scenario: Adopted wins over trial
- **WHEN** an adopted tool and a trial tool claim the same phase and neither lists the other under `overlaps`
- **THEN** the adopted tool owns the phase

### Requirement: Projects receive routing rules
When a project is bootstrapped or re-synced, the kit SHALL write routing rules derived from the lane map into the project's agent instructions. The rules state which skill to use for each phase and which overlapping skills not to use. User-written instructions SHALL be preserved.

#### Scenario: Routing rules present
- **WHEN** a project is bootstrapped
- **THEN** its agent instructions contain a routing section matching the current lane map

#### Scenario: User edits preserved
- **WHEN** routing rules are re-synced in a project whose instructions contain user-written sections
- **THEN** only the routing section changes

### Requirement: Next-step suggestion
The next-step skill SHALL inspect the project's current state (active OpenSpec change and its artifact and task status) and SHALL suggest the next step with the owning skill from the lane map, with a one-line reason. When the active change has open decisions in its decision record, the suggestion SHALL add how many are open and the date of the oldest, as a reminder, never the next step itself.

#### Scenario: Planning incomplete
- **WHEN** the active change has a proposal but no specs
- **THEN** the suggestion is to continue the change with the artifact workflow, naming the next artifact

#### Scenario: Ready check before the build
- **GIVEN** planning is complete, no task is checked, and the change has no readiness check recorded
- **WHEN** the user asks what's next
- **THEN** the suggestion is the `ready` phase owner (`/kit:ready`), with the build phase owner named as the step after it

#### Scenario: Tasks ready
- **WHEN** planning is complete, a readiness check is recorded or a task is already checked, and tasks are unchecked
- **THEN** the suggestion is the build phase owner (e.g. apply with the TDD skill)

#### Scenario: Open decisions shown
- **GIVEN** the active change has one decision marked `later` on 2026-10-12
- **WHEN** the user asks what's next
- **THEN** the suggestion adds "1 decision still open since 2026-10-12"

#### Scenario: PRD questions put off for later
- **GIVEN** the Draft PRD `sidebar` has 4 open questions
- **WHEN** the user asks what's next
- **THEN** the suggestion is unchanged, and it adds "PRD "sidebar" has 4 open question(s) to answer before Ready"

#### Scenario: No active change
- **WHEN** the project has no active change, none of the PRD rules apply, no open explore record and no roadmap, and it isn't a new project (it has notes, PRDs or changes, or no knowledge folder)
- **THEN** the suggestion is the `status` phase owner (`/kit:status`), saying nothing is in progress and to pick the next item there

#### Scenario: Nothing open, items left for later
- **GIVEN** no active change, no PRD in a flow, no open explore record, no roadmap, 2 decisions left for later in archived changes and 1 PRD question put off for later
- **WHEN** the user runs `/kit:next`
- **THEN** it shows "Nothing open", the count "3 items left for later (2 from builds, 1 PRD question)", and the lines "run `/kit:status` to see what's next" and "`/kit:roadmap` to change the order"
- **AND** it runs no other skill or command by itself

#### Scenario: Ready PRD before status
- **GIVEN** no active change and the PRD `gift-cards` is `Ready` with no change
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/openspec-propose` naming `gift-cards`, not `/kit:status`

#### Scenario: Several active changes
- **GIVEN** active changes `notes-search` and `task-board`
- **WHEN** the user runs `/kit:next` without naming a change
- **THEN** the suggestion lists both and the skill asks which one
- **AND** after the user picks `task-board`, the suggestion is `task-board`'s step

#### Scenario: Named change not active
- **GIVEN** active changes `notes-search` and `task-board`
- **WHEN** the user runs `/kit:next --change nope`
- **THEN** it says no active change is named "nope" and lists both to choose from

#### Scenario: One active change
- **GIVEN** one active change with open tasks
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is the same as before this change, with no question asked

#### Scenario: Loose ends in the Nothing open count
- **GIVEN** no active change, no PRD in a flow, no open explore record, no roadmap, and 4 open loose ends of which 1 is `accepted`
- **WHEN** the user runs `/kit:next`
- **THEN** the message counts 3 loose ends among the items left for later

#### Scenario: Loose end blocking the change
- **GIVEN** the active change `tables-in-notes` with open tasks, and the open loose end `L3` "Check paste from Word" blocking `tables-in-notes`
- **WHEN** the user runs `/kit:next`
- **THEN** the step is unchanged, and a reminder line names `L3` as blocking this change

#### Scenario: Explore with open questions
- **GIVEN** no active change, no PRD in a flow, and the explore record `kit-status` with open questions Q1 "one command or two" and Q2 "status vs roadmap report"
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/openspec-explore`, naming the record and both questions

#### Scenario: Explore ready for a PRD
- **GIVEN** no active change, no PRD in a flow, and the explore record `kit-status` with no open question and no PRD
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/kit:prd`, naming the record

#### Scenario: Next task on the roadmap
- **GIVEN** nothing in a flow, and the roadmap's current milestone M12a active with T4 "/kit:next offers explore or PRD" open
- **WHEN** the user runs `/kit:next`
- **THEN** it names M12a T4 and suggests starting with `/openspec-explore`

#### Scenario: Milestone done, next milestone
- **GIVEN** nothing in a flow, every task of the active milestone M12a ticked, and M12 "Acme proof" next in the order
- **WHEN** the user runs `/kit:next`
- **THEN** it says M12a is done, names M12, and points to `/kit:roadmap` to mark M12a done
- **AND** the roadmap files are unchanged

### Requirement: Tool updates trigger lane review
When a registry entry's installed version is newer than its reviewed version, the kit SHALL flag the entry for review. Owners and verdicts SHALL NOT change automatically.

#### Scenario: Updated tool flagged
- **WHEN** Superpowers updates past its reviewed version
- **THEN** the entry is flagged "needs review" in validation output, and its lane ownership is unchanged

### Requirement: Capture and PRD phases in the lane map
The registry SHALL define the phases `capture` and `prd`. The lane map SHALL show their owner and skill (the kit: `/kit:capture` and `/kit:prd`) by the same owner rules as every other phase.

#### Scenario: Lane map shows the new phases
- **WHEN** the lane map is generated from the registry
- **THEN** `capture` is owned by `kit` with `/kit:capture`, and `prd` by `kit` with `/kit:prd`

### Requirement: Next-step suggestion uses PRD status
Before falling back to the OpenSpec-based suggestion, the next-step skill SHALL check the project's PRDs and SHALL suggest, with a one-line reason:
- the `artifacts` phase owner (e.g. `/openspec-propose`), naming the PRD, when a PRD is `Ready`, no change uses it, and no change is active;
- reviewing the plan, when a `Building` PRD's file changed after the commit its change recorded.

#### Scenario: Ready PRD without a change
- **WHEN** `prds/gift-cards.md` is `Ready`, no change names it, and no change is active
- **THEN** the suggestion is `/openspec-propose`, naming `gift-cards`

#### Scenario: Ready PRD waits for the active change
- **GIVEN** an active change `acme-canvas` with open tasks
- **AND** `prds/gift-cards.md` is `Ready` and no change names it
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/openspec-apply-change` for `acme-canvas`, with the line "PRD gift-cards is Ready; it waits until acme-canvas is done"

#### Scenario: PRD changed since planning
- **WHEN** a `Building` PRD has commits after the commit its change recorded
- **THEN** the suggestion says the PRD changed since planning and names the change to review

#### Scenario: Archived change
- **WHEN** the change named in a `Building` PRD is archived
- **THEN** the suggestion asks whether that PRD is done or continues in another change, offering `/kit:prd` to mark it `Shipped` or link the next change, and nothing is written

#### Scenario: Notes but no PRD
- **WHEN** the project has notes, no PRDs, no explore record and no active change
- **THEN** the suggestion is not `/kit:prd` and says nothing about the notes; it is the step outside a flow (the roadmap's next step, or "Nothing open")

#### Scenario: No knowledge folder
- **WHEN** the project has no knowledge folder
- **THEN** the suggestion is the same as before this change

### Requirement: Ready PRDs picked newest-updated first
When several PRDs are Ready and no change uses them, the next-step suggestion SHALL name the most recently updated one, and SHALL list the others in the same newest-first order.

#### Scenario: Two Ready PRDs
- **WHEN** `prds/old.md` and `prds/new.md` are both Ready, and `new` was updated more recently
- **THEN** the suggestion names `new`, and lists `old` under the other Ready PRDs

### Requirement: Library docs rule in the routing block
The routing rules SHALL tell the agent to look up current library documentation with context7 through `npx` (no install, no sign-in) before writing code against a library API it isn't sure of for the project's installed version, and after a build, type or test error that comes from a library. The starter SHALL NOT require a context7 setup or sign-in.

#### Scenario: Rule present
- **WHEN** a project is bootstrapped
- **THEN** its routing section contains the library docs rule with the `npx -y ctx7@latest` commands

#### Scenario: No sign-in step
- **WHEN** the starter sets up any project
- **THEN** no context7 step appears under "Needs you"

### Requirement: Ready phase in the lane map
The registry SHALL define a `ready` phase between `plan` and `build`. The kit SHALL own it, with the skill `/kit:ready`, by the same owner rules as every other phase. The routing rules SHALL say to run `/kit:ready` after planning is complete and before `/openspec-apply-change`, and that it warns and never blocks.

#### Scenario: Lane map shows the ready phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `ready` after `plan` and before `build`, owned by the kit with `/kit:ready`

### Requirement: Given/When/Then rule in the routing block
The routing rules SHALL tell the proposal step to write spec scenarios from the PRD's Given/When/Then stories when the PRD has them, and to add a `- **GIVEN**` line to a scenario whenever the behavior depends on a starting state.

#### Scenario: Story carried into a scenario
- **GIVEN** a Ready PRD with the story "Given a board with 1,000 stickies, when I zoom out, then panning stays smooth"
- **WHEN** the proposal step writes the specs
- **THEN** a scenario has GIVEN, WHEN and THEN lines that match the story

### Requirement: Docs phase in the lane map
The registry SHALL define a `docs` phase after `close` (the archive phase). The kit SHALL own it, with the skill `/kit:docs`, by the same owner rules as every other phase.

#### Scenario: Lane map shows the docs phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `docs` after `close`, owned by the kit with `/kit:docs`

### Requirement: Stale docs page suggested
When the project has `knowledge/docs/index.html` and an archived change is newer than the page, the next-step suggestion SHALL add a one-line reminder to run `/kit:docs`. It SHALL be a reminder, never the next step itself. A project without the page SHALL get no reminder.

#### Scenario: Page behind the archive
- **GIVEN** the page was built on 2026-10-12 and a change was archived on 2026-10-14
- **WHEN** the user asks what's next
- **THEN** the suggestion adds "docs page is older than the last archive; run /kit:docs"

#### Scenario: No page yet
- **GIVEN** the project has no `knowledge/docs/index.html`
- **WHEN** the user asks what's next
- **THEN** no docs reminder is shown

### Requirement: Assess phase in the lane map
The registry SHALL define an `assess` phase, owned by the kit with the skill `/kit:harness-review`, by the same owner rules as every other phase.

#### Scenario: Lane map shows the assess phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `assess`, owned by the kit with `/kit:harness-review`

### Requirement: Kit issues go to GitHub
The `kit-issues` phase SHALL route to the kit repo's GitHub issues page. No routing text, skill or README SHALL name `/kit:feedback`.

#### Scenario: Routing block after a re-sync
- **GIVEN** a kit project whose routing block names `/kit:feedback`
- **WHEN** the project is re-synced with `/kit:start`
- **THEN** the new block points kit issues to the GitHub issues page, and `/kit:feedback` appears nowhere in it

### Requirement: Roadmap phase in the lane map
The registry SHALL define a `roadmap` phase, owned by the kit with the skill `/kit:roadmap`, by the same owner rules as every other phase.

#### Scenario: Lane map shows the roadmap phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `roadmap`, owned by the kit with `/kit:roadmap`

### Requirement: Status phase in the lane map
The registry SHALL define a `status` phase, owned by the kit with the skill `/kit:status`, by the same owner rules as every other phase.

#### Scenario: Lane map shows the status phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `status`, owned by the kit with `/kit:status`

### Requirement: Loose ends phase in the lane map
The registry SHALL define a `loose-ends` phase, owned by the kit with the skill `/kit:loose-ends`, by the same owner rules as every other phase.

#### Scenario: Lane map shows the loose ends phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `loose-ends`, owned by the kit with `/kit:loose-ends`

### Requirement: Loose ends rule in the routing block
The routing rules SHALL tell the agent to collect what it puts aside during a step (apply, verify, archive, or a long chat) and, at the end of the step, to offer them once as loose ends through `/kit:loose-ends`, pointing items that belong to a change, a PRD or the roadmap to that owner instead.

#### Scenario: Loose ends rule after a re-sync
- **WHEN** a kit project's routing block is written or re-synced
- **THEN** it contains the end-of-step loose ends rule naming `/kit:loose-ends`

### Requirement: Explore rule in the routing block
The routing rules SHALL tell the agent that a flow starts at `/openspec-explore`, that notes are input it reads and never a step of their own, and that at the end of an explore it SHALL save or update the explore record through `/kit:explore-record` by default and show what it wrote.

#### Scenario: Explore rule after a re-sync
- **WHEN** a kit project's routing block is written or re-synced
- **THEN** it contains the explore rule naming the explore record

### Requirement: Safeguards rule in the routing block
The routing block SHALL tell the agent to follow the change's `design.md` Safeguards section during `/openspec-apply-change`: a worktree and the spec review after each task group, when chosen. With no Safeguards section, the agent SHALL NOT add a worktree or group reviews on its own. The routing block SHALL NOT mention a flow judge or a second flow, and SHALL NOT tell the agent to build with subagents or Superpowers. The "Old design chose subagents" scenario covers older changes.

#### Scenario: Worktree chosen in the Safeguards
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent starts `/openspec-apply-change`
- **THEN** it builds in a native worktree and says where the files are

#### Scenario: No Safeguards section
- **WHEN** the change has no Safeguards section
- **THEN** the agent builds in the current branch, with no worktree and no group reviews

#### Scenario: Clean-up offered after the merge back
- **GIVEN** change `acme-part-a` was built in `.claude/worktrees/acme-part-a` on branch `wt/acme-part-a`
- **WHEN** the merge back succeeds
- **THEN** the agent asks whether to remove the worktree and its branch, and removes them only on a yes, without `--force` or `-D`

#### Scenario: Clean-up refused by git
- **GIVEN** the worktree still has an untracked note
- **WHEN** the user says yes to the clean-up
- **THEN** git refuses, the agent names the file, and nothing is removed

#### Scenario: Group review chosen
- **GIVEN** the change's Safeguards choose the spec review per task group, and `tasks.md` has 5 groups
- **WHEN** the agent finishes group 2 during apply
- **THEN** it sends `kit:spec-reviewer` the diff of group 2 and the change name, and fixes the findings it accepts before group 3 starts

#### Scenario: Old design chose subagents
- **GIVEN** an older change's Safeguards chose `subagents`
- **WHEN** the agent starts `/openspec-apply-change`
- **THEN** it builds without subagents or Superpowers, and says the safeguard was replaced by the spec review per task group

### Requirement: First step on a new project
When nothing is open and the project has no notes, PRDs, explore records or changes (active or archived), the next-step skill SHALL suggest the capture lane's owner (`/kit:capture`) for ideas and notes, and name the brainstorm lane's owner (`/openspec-explore`) for an idea the user already has, instead of "Nothing open", keeping the count of items left for later.

#### Scenario: Empty project after setup
- **GIVEN** a project set up by the kit with no notes, PRDs, explore records or changes
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/kit:capture`, and the reason also names `/openspec-explore` for an idea they already have

#### Scenario: Project with history
- **GIVEN** a project with archived changes and nothing open
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is "Nothing open" as before

### Requirement: Next-step suggestion with PRD parts
The next-step skill SHALL treat a part like a PRD in its PRD rules: a Ready part with no change can be proposed, and a Building part's archived change leads to the "done or continues" question for that part. A parent that has parts SHALL never be suggested for a proposal itself. A `Dropped` PRD or part SHALL never lead to a suggestion.

#### Scenario: Ready part
- **GIVEN** parent `acme-v1` (Ready) with part `part-b` (Ready, no change) and no active change
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/openspec-propose`, naming `acme-v1/part-b`, not `acme-v1`

#### Scenario: Ready part waits for the active change
- **GIVEN** an active change `acme-part-a` with open tasks, and part `acme-v1/part-b` Ready with no change
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is for `acme-part-a`, with the line "PRD acme-v1/part-b is Ready; it waits until acme-part-a is done"

### Requirement: PRD changed checked per part and parent
For a Building part whose change recorded both a part line and a parent line, the next-step skill SHALL suggest reviewing the plan when the part's file or the parent's file changed after the commit recorded for it, and SHALL name which file changed. An edit to another part SHALL NOT trigger it, and neither SHALL an edit to the parent's Parts section alone. A proposal with no parent line SHALL be checked against the part only.

#### Scenario: Other part edited
- **GIVEN** change `acme-part-a` recorded `acme-v1/part-a` and parent `acme-v1`, and only `acme-v1/part-b.md` has commits since
- **WHEN** the user runs `/kit:next`
- **THEN** there is no "PRD changed" suggestion for `acme-part-a`

#### Scenario: Parent edited
- **GIVEN** change `acme-part-a` recorded parent `acme-v1` at commit `5d6e7f8`, and `prds/acme-v1.md` has commits since
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion says parent PRD `acme-v1` changed after `acme-part-a` was planned, and to review the plan against it

#### Scenario: Parent edited, project in a subfolder of the repo
- **GIVEN** the project folder is a subfolder of its git repo, and the parent was edited after the commit its change recorded
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion says parent PRD `acme-v1` changed, the same as at the repo root

#### Scenario: Part added to the parent
- **GIVEN** change `acme-part-a` recorded parent `acme-v1` at `5d6e7f8`, and since then only a row for a new part was added to the parent's Parts section
- **WHEN** the user runs `/kit:next`
- **THEN** there is no "PRD changed" suggestion for `acme-part-a`

#### Scenario: Own part edited
- **GIVEN** change `acme-part-a` recorded `acme-v1/part-a` at `1a2b3c4`, and `prds/acme-v1/part-a.md` has commits since
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion says PRD `acme-v1/part-a` changed after `acme-part-a` was planned

### Requirement: Leftover worktree reminder
When a worktree under `.claude/worktrees/<name>` still exists and change `<name>` is archived, the next-step skill SHALL add one reminder line that names the worktree and its branch and says to remove them with `/kit:worktree`, alongside any suggestion. It SHALL show the line once per worktree, and SHALL never make it the next step. When the close step or close reminder already covers that worktree, this line SHALL be left out.

#### Scenario: Worktree left after archive
- **GIVEN** change `acme-part-a` is archived and `.claude/worktrees/acme-part-a` still exists
- **WHEN** the user runs `/kit:next`
- **THEN** the output has a line naming the worktree and branch `wt/acme-part-a`, with `/kit:worktree` to remove them and no plain `git worktree remove`

#### Scenario: Reminder shown once
- **GIVEN** the reminder for `.claude/worktrees/acme-part-a` was shown before
- **WHEN** the user runs `/kit:next` again
- **THEN** there is no reminder line for it

#### Scenario: Worktree of an active change
- **GIVEN** change `acme-part-b` is active and `.claude/worktrees/acme-part-b` exists
- **WHEN** the user runs `/kit:next`
- **THEN** there is no reminder line for it

#### Scenario: Covered by the close step
- **GIVEN** `acme-part-a` was archived last and its worktree is still there
- **WHEN** `/kit:next` offers to close `acme-part-a`
- **THEN** there is no separate reminder line for that worktree

### Requirement: Several steps run in order
When the user asks for several workflow steps at once ("verify then archive"), the next-step skill SHALL run them in the order named, one skill at a time, each with its own rules. When a step asks the user, blocks or reports a HARD item, it SHALL stop there, name the step that comes next, and wait. It SHALL NOT add or skip a step. The routing block SHALL send such requests to `/kit:next`.

#### Scenario: Verify then archive, verify passes
- **GIVEN** a change whose tasks are all done
- **WHEN** the user asks "verify then archive"
- **THEN** `/kit:verify` runs to its end, then the archive runs

#### Scenario: Verify then archive, verify fails
- **GIVEN** a change whose verify will report a HARD item
- **WHEN** the user asks "verify then archive"
- **THEN** the agent stops after `/kit:verify`, shows the HARD item, says the archive comes next once it's fixed, and doesn't archive

### Requirement: Worktree clean-up after the merge back
After a successful merge back from a worktree, the routing block SHALL tell the agent to offer, once, to remove the worktree and delete its branch, and to do it only on a yes. The removal SHALL never force: when git refuses (uncommitted or untracked files, or a branch that isn't merged), the agent SHALL list what's left and remove nothing. On a no, both SHALL stay.

#### Scenario: Clean-up declined
- **GIVEN** a worktree build merged back
- **WHEN** the agent offers the clean-up and the user says no
- **THEN** the worktree and its branch both stay

### Requirement: Building PRD after its change is archived
When the change named in a `Building` PRD is archived, the next-step skill SHALL suggest asking whether the PRD is done or continues in another change (mark it `Shipped`, or link the next change), with a one-line reason.

#### Scenario: Change of a Building PRD archived
- **GIVEN** a `Building` PRD whose change is archived
- **WHEN** the next-step skill runs
- **THEN** it suggests asking whether to mark the PRD `Shipped` or link the next change

### Requirement: Ready PRD waits for the active change
While a change is active, a `Ready` PRD without a change SHALL NOT replace the suggestion for the active change; the suggestion SHALL carry one line saying the PRD is waiting until the active change is done.

#### Scenario: Ready PRD during a build
- **GIVEN** an active change and a `Ready` PRD no change uses
- **WHEN** the next-step skill runs
- **THEN** the suggestion stays on the active change, with one line that the PRD waits until it is done

### Requirement: PRD rules leave the rest unchanged
When none of the PRD rules apply, the OpenSpec-based suggestion SHALL be unchanged. Notes alone SHALL NOT lead to any suggestion: a note is input that an explore reads, not a step. Invalid PRDs SHALL be reported, not guessed.

#### Scenario: Invalid PRD
- **GIVEN** a PRD with an invalid status
- **WHEN** the next-step skill runs
- **THEN** the PRD is reported as invalid and no step is guessed from it

### Requirement: PRD open questions in the next step
When a PRD in `Draft` or `Review` has items under Open questions, the suggestion SHALL add a one-line reminder naming the PRD and the count, never as the next step itself.

#### Scenario: Draft PRD with open questions
- **GIVEN** a `Draft` PRD with two items under Open questions
- **WHEN** the next-step skill runs
- **THEN** the step is unchanged and one reminder line names the PRD and "2 open questions"

### Requirement: Next step follows the explore stage
The next-step skill works inside one item; choosing the item belongs to the status skill. After the change and PRD rules, the suggestion SHALL follow the explore stage: a record `ready-for-prd` -> the `prd` phase owner, naming the record; a record `exploring` -> the `brainstorm` phase owner (`/openspec-explore`), naming its open questions; with several open records and none named, it SHALL list them and the skill SHALL ask which one (`--explore <slug>`).

#### Scenario: Explore record ready for a PRD
- **GIVEN** no active change and an explore record `ready-for-prd`
- **WHEN** the next-step skill runs
- **THEN** the suggestion is the `prd` phase owner, naming the record

### Requirement: Next step from the roadmap
When nothing is under way (no active or unclosed change, none of the PRD rules apply, no open explore record) and the project has a roadmap, the suggestion SHALL name the current milestone's next open task and suggest starting with `/openspec-explore`; when every task of the current milestone is ticked, it SHALL say the milestone is done, name the next one, and point to `/kit:roadmap`. It SHALL NOT write the roadmap. With no roadmap, the suggestion SHALL be the `status` phase owner.

#### Scenario: Nothing under way, roadmap present
- **GIVEN** no active change, no PRD step, no open explore record, and a roadmap whose current milestone has an open task
- **WHEN** the next-step skill runs
- **THEN** it names that task and suggests starting with `/openspec-explore`, and the roadmap is not written

### Requirement: Next step with several active changes
When several changes are active and none is named, the suggestion SHALL list them and the skill SHALL ask the user which one; when a change is named (`--change <name>`), the suggestion SHALL be that change's step.

#### Scenario: Two active changes, none named
- **GIVEN** two active changes
- **WHEN** the next-step skill runs without `--change`
- **THEN** both are listed and the user is asked which one

### Requirement: Loose ends in the next step
Open loose ends (except `accepted` ones) SHALL be included in the "Nothing open" count. When a loose end blocks the change the suggestion is for, the suggestion SHALL add it as a one-line reminder, never as the next step.

#### Scenario: Loose end blocks the change
- **GIVEN** an open loose end that blocks the active change
- **WHEN** the next-step skill runs
- **THEN** the step is unchanged and one reminder line names the loose end

### Requirement: Kit owns next and status beside the OpenSpec router
The routing block SHALL tell the agent that "what's next", "where are we" and "where does this change stand" go to `/kit:next` (inside one item) or `/kit:status` (across the project), not to OpenSpec's `/openspec` router, because the kit's answer includes its own steps (`/kit:ready`, `/kit:verify`, docs, roadmap). Plain OpenSpec requests (write the next artifact, how a profile works) MAY go to the router or the named OpenSpec skill.

#### Scenario: What's next in a kit project
- **GIVEN** a kit project with OpenSpec 2.2 installed, including the `/openspec` router
- **WHEN** the user asks "what's next?"
- **THEN** the agent uses `/kit:next`, not the `/openspec` router

#### Scenario: Where things stand
- **WHEN** the user asks where the project stands
- **THEN** the agent uses `/kit:status`

#### Scenario: Plain OpenSpec request
- **WHEN** the user asks how to change their OpenSpec profile
- **THEN** the routing block does not send it to a kit skill

### Requirement: Reminder for old OpenSpec skills
When a project still has OpenSpec 1.x skills (`/opsx:` command files, or OpenSpec skills with the `generatedBy` stamp that only 1.x writes), the next-step suggestion SHALL add one line saying the kit now names the `/openspec-*` skills, that `/kit:start` re-sync updates them, and to finish open OpenSpec changes first. The line SHALL be a reminder, never the next step itself, and SHALL NOT block anything.

#### Scenario: Project on 1.x skills
- **GIVEN** a kit project with `/opsx:` command files in `.claude/commands/opsx/`, or OpenSpec skills stamped `generatedBy` by 1.x
- **WHEN** the next-step skill runs
- **THEN** the suggestion is unchanged and one reminder line names `/kit:start` re-sync to get the `/openspec-*` skills, after open OpenSpec changes are finished

#### Scenario: Project on 2.x skills
- **GIVEN** a kit project with 2.x OpenSpec skills (no `generatedBy` stamp, with or without the `openspec` router skill) and no `/opsx:` command files; an empty `.claude/commands/opsx/` folder counts as none
- **WHEN** the next-step skill runs
- **THEN** no reminder line is added

### Requirement: Command shapes for worktree builds
When the Safeguards choose a worktree, the routing block SHALL tell the agent, before the build starts, to run one simple command per call in the worktree, to write a multi-step script as a file in the scratchpad and run that file, and not to use heredocs, chained commands or commands built from variables there.

#### Scenario: Worktree chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent reads the routing block at `/openspec-apply-change`
- **THEN** the worktree rule names one command per call, scripts as files in the scratchpad, and no heredocs, chains or variable-built commands

#### Scenario: No worktree
- **WHEN** the change has no Safeguards section
- **THEN** the agent builds in the current branch, and the command-shape guidance doesn't apply

### Requirement: Mockups while planning

While exploring, writing a PRD or planning a change, the routing block SHALL tell Claude to offer a rough local page when a layout is hard to picture, and to make it on a yes or when the user asks. The page SHALL be written inside the git folder (`git rev-parse --git-dir`), never committed, or to the session's scratch folder outside a git repository, and opened on the user's computer. What was decided SHALL go into the planning text, and the mockup SHALL NOT be kept.

#### Scenario: Layout hard to picture
- **GIVEN** the user is planning a settings screen with tabs, a list and a side panel
- **WHEN** it isn't clear how they sit together
- **THEN** Claude offers a rough mockup once, and on a yes writes `kit-mockup.html` inside the git folder and opens it

#### Scenario: User asks to see it
- **WHEN** the user says "show me how that would look" while planning
- **THEN** Claude makes the mockup without asking again

#### Scenario: Nothing left behind
- **WHEN** the user has seen the mockup and the planning goes on
- **THEN** `git status` shows no new file, and what was decided is in the explore record, the PRD or the design

#### Scenario: No layout to picture
- **WHEN** the planning is about a script, a rule or a flow with no screen
- **THEN** no mockup is offered

### Requirement: Next answers for the session's track
`/kit:next` SHALL answer for the session's track when one is found. With no track found, two or more active milestones and no change named, it SHALL ask once which track the session is on.

#### Scenario: Stays on the track
- **WHEN** the session's track is M28 with T2 and T3 open, M21 is also active, and the user asks for next
- **THEN** next names "For M28: T2 ..." and never an M21 task

#### Scenario: Last task
- **WHEN** M28 has only T3 open
- **THEN** next names T3 and says it is the last one on M28

#### Scenario: Out of tasks
- **WHEN** M28 has no open tasks
- **THEN** next says M28 has no open tasks, lists the other active or planned tracks, and asks the user what to pick

#### Scenario: Track unknown
- **WHEN** no track is found, M28 and M21 are active, and no change is named
- **THEN** next asks which track this session is on, listing M28 and M21, and the skill remembers the answer with `roadmap.mjs track --set`

#### Scenario: Only the track's changes
- **WHEN** the session is on a milestone track and there are active changes linked to that milestone
- **THEN** next works only on those changes

#### Scenario: First open task of the track
- **WHEN** the session is on a milestone track and no active change is linked to it
- **THEN** next names the track's first open task prefixed "For <ID>:"

#### Scenario: One active milestone
- **WHEN** no track is found and only one milestone is active
- **THEN** next behaves as before

### Requirement: The user's word wins over the track
The routing block SHALL tell the agent to stay on the session's track, to follow the user's instruction at once when it differs (a switch, or an off-track fix), and to record off-track work afterwards with one `roadmap.mjs note` line instead of stopping for a drift entry. When the fix is committed, the note SHALL go in the same commit.

#### Scenario: Off-track fix
- **WHEN** an agent on M28 is asked to fix an unrelated bug
- **THEN** it fixes it without asking for a drift entry and adds one note line to M28

#### Scenario: Off-track fix committed
- **GIVEN** an agent on M7 is asked to make an unrelated fix and commit it
- **WHEN** it commits the fix
- **THEN** the note line in M7's milestone file is in the same commit

### Requirement: Health check offered before a release
The routing block SHALL tell the agent to offer `/kit:health` once when the user asks to tag or release a version, and to go on without it on a no.

#### Scenario: Release asked
- **GIVEN** a project with the kit's routing block
- **WHEN** the user asks to tag a release
- **THEN** the agent offers `/kit:health` once before tagging, and tags without it on a no

### Requirement: Worktree skill in the routing block
When the Safeguards choose a worktree, the routing block SHALL tell the agent to create and set it up with `/kit:worktree`, and, after the merge back and the user's yes, to remove it with `/kit:worktree`, which never forces. It SHALL say to save a large review diff in the worktree's `.kit-tmp/`, not in `.git`.

#### Scenario: Worktree skill named when a worktree is chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent reads the routing block at `/openspec-apply-change`
- **THEN** it names `/kit:worktree` for the setup and for the clean-up, and `.kit-tmp/` for a large review diff

#### Scenario: Removal refused
- **GIVEN** the user said yes to the clean-up
- **WHEN** `/kit:worktree` refuses the removal
- **THEN** the agent tells the user what it named and removes nothing by hand

### Requirement: Test first for bug fixes
The routing block SHALL tell the agent that a bug fix (a bug the user reports, or a review finding that is a bug) starts with a test that fails on the current code. The agent SHALL run it and see it fail before the fix, and see it pass after. When a test isn't practical (wording, pure layout, a third-party outage), the agent SHALL say why instead.

#### Scenario: Bug reported by the user
- **GIVEN** a routed project and a user report that saving loses the title
- **WHEN** the agent fixes it
- **THEN** it first adds a test that fails on the current code, shows it failing, then fixes the code and shows it passing

#### Scenario: Test not practical
- **GIVEN** the bug is a wrong word in a label
- **WHEN** the agent fixes it
- **THEN** it says no test was added, and why

### Requirement: Fix all rule in the routing block
The routing block SHALL tell the agent that when the user says to fix all the findings or loose ends of a round, every item is either fixed or named with a reason, and the agent checks the list item by item (`verify.mjs open` for verify findings) before verify runs again.

#### Scenario: Fix all rule after a re-sync
- **WHEN** a kit project's routing block is written or re-synced
- **THEN** it contains the test-first rule and the fix-all rule

### Requirement: Registration while building
The routing block SHALL tell the agent that, during `/openspec-apply-change`, a component the change's Reuse section marks to be registered gets its DESIGN.md entry, and its story when the project has the component page, in the same change.

#### Scenario: Confirmed component built
- **GIVEN** a change whose Reuse section marks the segmented control to be registered, in a project with the component page
- **WHEN** the build adds `src/components/ui/segmented-control.tsx`
- **THEN** the same change adds a DESIGN.md entry naming that file and a story for it

#### Scenario: Rule in the routing block
- **GIVEN** a project re-synced with the kit
- **WHEN** CLAUDE.md's routing block is read
- **THEN** it has the registration rule

### Requirement: Close before the next item
When no change is active and the change archived last isn't closed yet, `/kit:next` SHALL offer `/kit:close` for it before any PRD, explore or roadmap step, name what's left, and say what comes after it. While another change is active (on a milestone track: one of that track), or when the user names an explore, it SHALL be a one-line reminder and never the step. On a milestone track, a change linked only to another milestone SHALL NOT be offered.

#### Scenario: Close comes before the roadmap
- **GIVEN** no active change, `add-x` archived last with its files uncommitted, and M14 T1 next on the roadmap
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/kit:close add-x` with the commit named as left, and it says M14 T1 comes after

#### Scenario: Older change archived in its worktree
- **GIVEN** no other change is under way, `add-a` is archived in its own worktree while `main` still has it active, and a newer change is already closed
- **WHEN** the user runs `/kit:next` from the main checkout
- **THEN** the suggestion is `/kit:close add-a`, never to verify or archive it again, and after a no it is only a one-line reminder

#### Scenario: Close comes before the PRD question
- **GIVEN** `add-x` archived last and not closed, and its PRD still `Building`
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is `/kit:close add-x`, and the PRD question comes once it is closed

#### Scenario: Another change is under way
- **GIVEN** `add-y` is active with open tasks, and `add-x` is archived but not closed
- **WHEN** the user runs `/kit:next`
- **THEN** the step is `add-y`'s, with one line saying `add-x` isn't closed yet

#### Scenario: Another track's change
- **GIVEN** the session's track is M28, and `add-x` is archived, not closed and linked only to M21
- **WHEN** the user runs `/kit:next`
- **THEN** closing `add-x` isn't offered

#### Scenario: Already closed
- **GIVEN** the change archived last is closed
- **WHEN** the user runs `/kit:next`
- **THEN** the suggestion is the same as before this change

### Requirement: A no to closing is remembered
When the user says no to closing a change, after its archive, in `/kit:next` or inside close itself, the kit SHALL remember it for that change on this machine and SHALL NOT ask again. `/kit:next` SHALL then show the next real step, with one reminder line until the change is closed. With no answer yet, close SHALL stay the first suggestion.

#### Scenario: No after the archive
- **GIVEN** `add-x` was just archived, the agent asked whether to close it, and the user said no
- **WHEN** the user runs `/kit:next` later
- **THEN** the step is the next real one, with one line saying `add-x` isn't closed yet and no question about it

#### Scenario: No inside close
- **GIVEN** the user runs `/kit:close add-x` and says no to merging back and removing the worktree
- **WHEN** the user runs `/kit:next` later
- **THEN** there is one line saying `add-x` isn't closed yet and no question about it

#### Scenario: Never answered
- **GIVEN** `add-x` is archived and not closed, and the user never answered the question
- **WHEN** the user runs `/kit:next` a second time
- **THEN** close is still the first suggestion

#### Scenario: Archived by hand
- **GIVEN** the user archived `add-x` in their own terminal
- **WHEN** the user runs `/kit:next`
- **THEN** it says `add-x` was archived and offers to close it

#### Scenario: Next change archived
- **GIVEN** the user said no to closing `add-x`, and `add-y` is archived after it
- **WHEN** the archive of `add-y` finishes
- **THEN** the agent asks whether to close `add-y`

### Requirement: Close rule in the routing block
The routing block SHALL tell the agent that, right after an archive, it asks once whether to close the change now and runs `/kit:close` itself on a yes. When the user already asked to close, the agent SHALL run it without asking.

#### Scenario: Yes after the archive
- **GIVEN** `add-x` was just archived and the agent asked whether to close it
- **WHEN** the user says yes
- **THEN** the agent runs `/kit:close add-x`, and the user types no command

#### Scenario: Archive and close asked together
- **WHEN** the user says "archive it and close"
- **THEN** the agent archives, then runs close without asking again

### Requirement: Waiting for another change
A proposal MAY hold a line `Waits for: <change>, <change>`. The next step for that change SHALL say for each one whether it is merged, meaning archived in the main checkout. It SHALL NOT stop the user from going on.

#### Scenario: Not merged yet
- **GIVEN** `add-b` waits for `add-a`, which is still active
- **WHEN** next runs for `add-b`
- **THEN** it gives the usual step, and says that `add-a` isn't merged yet

#### Scenario: Merged now
- **GIVEN** `add-a` is archived in the main checkout, and the worktree of `add-b` doesn't have it yet
- **WHEN** next runs in that worktree
- **THEN** it says `add-a` is merged, and to bring main into this branch

#### Scenario: Unknown name
- **GIVEN** `add-b` waits for `ad-a`, and no change has that name
- **WHEN** next runs for `add-b`
- **THEN** it says no change with that name was found
