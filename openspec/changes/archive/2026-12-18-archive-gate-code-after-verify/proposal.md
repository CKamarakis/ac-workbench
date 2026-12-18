# Proposal

## Why

A trial of tech-debt-skill on the kit (2026-12-18, `evals/trials/health-check-reuse.md`) found that the archive gate trusted a passing verify report even when code changed after it. Kit 2.2.1 fixed it outside a change by comparing the report's commit with the working tree. A review then showed that comparison blocks code verified before it was committed (the usual flow), and also blocks after a merge, in a project inside a subfolder, and misses new files. This change replaces it with a fingerprint of the code and records the behaviour in the quality-gates spec.

## What Changes

- A verify run saves a fingerprint of the project's code (a git tree id of tracked and new files, without `openspec/`, the knowledge folder, `.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md` and `DESIGN.md`), built in a scratch index so the real one is untouched.
- The archive gate builds the fingerprint again and blocks when it differs, naming up to five files and saying to re-run `/kit:verify`. Committing the verified code doesn't change it.
- A report without a fingerprint (older kit versions) passes, as before 2.2.1. A value that isn't an object id never reaches git.

## Capabilities

### New Capabilities

### Modified Capabilities
- `quality-gates`: the archive gate notices code changed after verify (one added requirement).

## Impact

`plugins/kit/scripts/verify.mjs` (`codeTree`, `changedAfterVerify`, the report's new `code` field), `plugins/kit/hooks/archive-gate.mjs`, the verify skill's step 9, tests in `tests/kit/hooks.test.mjs`. Kit 2.3.1.
