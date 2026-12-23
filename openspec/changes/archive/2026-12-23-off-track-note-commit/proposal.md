# Proposal

## Why

In the M28 T3 trial on Acme (2026-12-23, `evals/trials/m28-t3-agent-tracks-trial.md`), an agent asked to make an off-track fix "and commit it on this branch" committed only the fix. It left the track's note line uncommitted for a later commit. A merge before that commit leaves the note out of the record.

## What Changes

- The routing block's tracks rule says the off-track note goes in the same commit as the fix, when the fix is committed.
- Kit 2.6.4.

## Capabilities

### New Capabilities

### Modified Capabilities
- `skill-routing`: the off-track note is committed with the fix.

## Impact

- `plugins/kit/scripts/lanes.mjs` (the tracks line), `tests/kit/lanes.test.mjs`, CHANGELOG, plugin.json.
