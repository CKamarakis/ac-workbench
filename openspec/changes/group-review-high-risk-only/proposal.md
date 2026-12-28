## Why

`/kit:ready` suggests a spec review after each task group at high risk, and also for any change with 5 or more task groups. The second reason costs a lot and says little about risk. One build on Acme (2026-12-26) ran 5 review agents, and the last one alone took 213k tokens. `/kit:verify` reviews the whole change against its spec again anyway (loose end L57).

## What Changes

- The spec review after each task group is suggested only when reach, undo or safety is rated high.
- The number of task groups no longer counts.
- The user can still choose it for any change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `build-readiness`: "Safeguards recommended from the ratings" drops the task group count.

## Impact

`plugins/kit/scripts/ready.mjs`, the ready skill, their tests and one eval. A design that already chose the group review keeps it.
