# Spec Delta

## ADDED Requirements

### Requirement: Worktree skill in the routing block
When the Safeguards choose a worktree, the routing block SHALL tell the agent to create and set it up with `/kit:worktree`, and, after the merge back and the user's yes, to remove it with `/kit:worktree`, which never forces. It SHALL say to save a large review diff in the worktree's `.kit-tmp/`, not in `.git`.

#### Scenario: Worktree chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent reads the routing block at `/openspec-apply-change`
- **THEN** it names `/kit:worktree` for the setup and for the clean-up, and `.kit-tmp/` for a large review diff

#### Scenario: Removal refused
- **GIVEN** the user said yes to the clean-up
- **WHEN** `/kit:worktree` refuses the removal
- **THEN** the agent tells the user what it named and removes nothing by hand

## MODIFIED Requirements

### Requirement: Leftover worktree reminder
When a worktree under `.claude/worktrees/<name>` still exists and change `<name>` is archived, the next-step skill SHALL add one reminder line that names the worktree and its branch and says to remove them with `/kit:worktree`, alongside any suggestion. It SHALL show the line once per worktree, and SHALL never make it the next step.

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
