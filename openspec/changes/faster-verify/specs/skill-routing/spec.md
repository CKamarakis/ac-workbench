## MODIFIED Requirements

### Requirement: Safeguards rule in the routing block
The routing block SHALL tell the agent to follow the change's `design.md` Safeguards section during `/openspec-apply-change`: a worktree and the spec review after each task group, when chosen. With no Safeguards section, the agent SHALL NOT add a worktree or group reviews on its own. The routing block SHALL NOT mention a flow judge or a second flow, and SHALL NOT tell the agent to build with subagents or Superpowers. The "Old design chose subagents" scenario covers older changes.

#### Scenario: Worktree chosen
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

## ADDED Requirements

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

#### Scenario: Rule present after a re-sync
- **WHEN** a kit project's routing block is written or re-synced
- **THEN** it contains the test-first rule and the fix-all rule
