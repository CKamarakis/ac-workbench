# Spec Delta

## MODIFIED Requirements

### Requirement: Worktree removal never forced
Close SHALL remove the change's worktree and its `wt/<change>` branch only after the merge back and the push (when one was offered) succeeded, with the kit's worktree script from the main checkout, which never forces. When the script refuses, close SHALL name what it says and remove nothing more. When the worktree stays, the close summary SHALL say to remove it later with `/kit:worktree`.

#### Scenario: Untracked file in the worktree
- **GIVEN** the worktree holds an untracked file
- **WHEN** close removes the worktree
- **THEN** the script refuses, close names the file, and the worktree and branch stay

#### Scenario: Worktree left for later
- **GIVEN** the user said no to the one question
- **WHEN** close shows its summary
- **THEN** the worktree line says to remove it with `/kit:worktree`, not with plain `git worktree remove`
