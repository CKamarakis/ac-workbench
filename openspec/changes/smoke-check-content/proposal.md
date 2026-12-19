# Proposal

## Why

`npm run smoke:check` compared files with the commit the last passing smoke run was recorded at. A smoke run on uncommitted files was recorded against the older commit, so right after a passing run the check still said "smoke test recommended" for the files it had just tested (seen on 2026-12-19). Loose end L40.

## What Changes

- `npm run smoke` records a hash of each kit file's content as the run starts, next to the commit.
- `npm run smoke:check` compares the kit files on disk with those hashes. A file edited, added or removed since the run counts. Committing the tested files changes nothing.
- A record from an older kit, with no hashes, is still compared by its commit.

```
smoke run starts -> hash kit files -> steps pass -> .smoke-pass.json { commit, files }
smoke:check -> hash kit files now -> differ from files? -> "recommended" + list : "not needed"
```

## Capabilities

### New Capabilities

### Modified Capabilities
- `kit-self-test`: "Smoke-test judge" compares file contents instead of the commit, with one added scenario.

## Impact

`tools/smoke-check.mjs` (`fingerprint`, `check`), `tools/smoke.mjs` (the record), tests in `tests/repo/smoke-check.test.mjs`. Repo tooling only: no kit plugin file changes, and `.smoke-pass.json` stays gitignored.
