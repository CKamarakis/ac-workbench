## Why

After one test script fails, the next verify run on the same code repeats every script, also the ones that just passed. On one web-ui project a flaky browser test (156 s) cost a second full run of about 15 minutes (issue #5).

## What Changes

- On the same code, scripts that passed keep their result. Only the ones that failed, ran out of time or never ran are run again.
- This also holds for optional scripts: a failed `lint` is now run again instead of being reused as a failure.
- A script that failed first and passed on a repeat says so in the report, so a flaky test stays visible.
- Changed code and `--fresh` still run everything.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-gates`: "Tests reused on the same code" is decided per script, and the new "First failure stays visible" keeps flaky tests in view.

## Impact

`plugins/kit/scripts/verify.mjs`, the verify skill, their tests and the verify evals.
