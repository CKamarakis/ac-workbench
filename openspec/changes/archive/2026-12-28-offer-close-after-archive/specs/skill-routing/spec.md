# Spec Delta

## MODIFIED Requirements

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

### Requirement: Next step from the roadmap
When nothing is under way (no active or unclosed change, none of the PRD rules apply, no open explore record) and the project has a roadmap, the suggestion SHALL name the current milestone's next open task and suggest starting with `/openspec-explore`; when every task of the current milestone is ticked, it SHALL say the milestone is done, name the next one, and point to `/kit:roadmap`. It SHALL NOT write the roadmap. With no roadmap, the suggestion SHALL be the `status` phase owner.

#### Scenario: Nothing under way, roadmap present
- **GIVEN** no active change, no PRD step, no open explore record, and a roadmap whose current milestone has an open task
- **WHEN** the next-step skill runs
- **THEN** it names that task and suggests starting with `/openspec-explore`, and the roadmap is not written

## ADDED Requirements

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
