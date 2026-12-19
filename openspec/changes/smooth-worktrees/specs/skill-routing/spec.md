# Spec Delta

## ADDED Requirements

### Requirement: Worktree script in the routing block
When the Safeguards choose a worktree, the routing block SHALL tell the agent to create and set it up with `worktree.mjs add --change <change>`, and, after the merge back and the user's yes, to remove it with `worktree.mjs remove --change <change>`. It SHALL say to replace a linked `node_modules` with a real install before adding a dependency, and to save a large review diff in `.kit-tmp/` in the worktree.

#### Scenario: Worktree chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent reads the routing block at `/openspec-apply-change`
- **THEN** it names `worktree.mjs add` for the setup and `worktree.mjs remove` for the clean-up

#### Scenario: Removal refused
- **GIVEN** the user said yes to the clean-up
- **WHEN** `worktree.mjs remove` refuses
- **THEN** the agent tells the user what it named and removes nothing by hand
