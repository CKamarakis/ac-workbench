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
