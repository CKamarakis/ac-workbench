## ADDED Requirements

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
When nothing is under way (no active change, none of the PRD rules apply, no open explore record) and the project has a roadmap, the suggestion SHALL name the current milestone's next open task and suggest starting with `/openspec-explore`; when every task of the current milestone is ticked, it SHALL say the milestone is done, name the next one, and point to `/kit:roadmap`. It SHALL NOT write the roadmap. With no roadmap, the suggestion SHALL be the `status` phase owner.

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

## MODIFIED Requirements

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

### Requirement: Ready phase in the lane map
The registry SHALL define a `ready` phase between `plan` and `build`. The kit SHALL own it, with the skill `/kit:ready`, by the same owner rules as every other phase. The routing rules SHALL say to run `/kit:ready` after planning is complete and before `/openspec-apply-change`, and that it warns and never blocks.

#### Scenario: Lane map shows the ready phase
- **WHEN** the lane map is built from the registry
- **THEN** it lists `ready` after `plan` and before `build`, owned by the kit with `/kit:ready`

### Requirement: Explore rule in the routing block
The routing rules SHALL tell the agent that a flow starts at `/openspec-explore`, that notes are input it reads and never a step of their own, and that at the end of an explore it SHALL save or update the explore record through `/kit:explore-record` by default and show what it wrote.

#### Scenario: Rule present after a re-sync
- **WHEN** a kit project's routing block is written or re-synced
- **THEN** it contains the explore rule naming the explore record

### Requirement: Safeguards rule in the routing block
The routing block SHALL tell the agent to follow the change's `design.md` Safeguards section during `/openspec-apply-change`: build in a native Claude Code worktree when the Safeguards choose one, and build with subagents only when they choose it. With no Safeguards section, the agent SHALL build as today and SHALL NOT add a worktree or subagents on its own. The routing block SHALL NOT mention a flow judge or a second flow.

#### Scenario: Worktree chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent starts `/openspec-apply-change`
- **THEN** it builds in a native worktree and says where the files are

#### Scenario: No Safeguards section
- **WHEN** the change has no Safeguards section
- **THEN** the agent builds in the current branch, with no worktree and no subagents

#### Scenario: Clean-up offered after the merge back
- **GIVEN** change `acme-part-a` was built in `.claude/worktrees/acme-part-a` on branch `wt/acme-part-a`
- **WHEN** the merge back succeeds
- **THEN** the agent asks whether to remove the worktree and its branch, and removes them only on a yes, without `--force` or `-D`

#### Scenario: Clean-up refused by git
- **GIVEN** the worktree still has an untracked note
- **WHEN** the user says yes to the clean-up
- **THEN** git refuses, the agent names the file, and nothing is removed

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
