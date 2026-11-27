## MODIFIED Requirements

### Requirement: Review owners
The registry SHALL make `/kit:verify` the owner of the `verify` phase and the built-in `/code-review` the owner of the `review` phase. The routing rules SHALL say to run `/kit:verify` before `/openspec-archive-change`, and the next-step suggestion SHALL suggest `/kit:verify` when all of a change's tasks are done and it has no passing report.

#### Scenario: Next step after tasks
- **WHEN** all tasks of the active change are done and it has no `verify.md`
- **THEN** the suggestion is `/kit:verify`, then `/openspec-archive-change`
