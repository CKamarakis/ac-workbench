# Spec Delta

## ADDED Requirements

### Requirement: Command shapes for worktree builds
When the Safeguards choose a worktree, the routing block SHALL tell the agent, before the build starts, to run one simple command per call in the worktree, to write a multi-step script as a file in the scratchpad and run that file, and not to use heredocs, chained commands or commands built from variables there.

#### Scenario: Worktree chosen
- **GIVEN** the change's Safeguards choose a worktree
- **WHEN** the agent reads the routing block at `/openspec-apply-change`
- **THEN** the worktree rule names one command per call, scripts as files in the scratchpad, and no heredocs, chains or variable-built commands

#### Scenario: No worktree
- **WHEN** the change has no Safeguards section
- **THEN** the agent builds in the current branch, and the command-shape guidance doesn't apply
