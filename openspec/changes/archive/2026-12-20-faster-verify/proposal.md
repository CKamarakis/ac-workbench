# Proposal

PRD: knowledge/prds/faster-verify-that-catches-more.md @ 1c187b7
Milestone: M35

## Why

On Acme, `/kit:verify` ran its 7 to 10 minute tests 3 to 6 times in at least 22 changes, often only to record a review or the docs sync, and still let browser, type and build breaks reach `main`. Close never looked at CI, which went red 13 times unnoticed. See the PRD's Problem section and `evals/trials/superpowers-review-2026-12-19.md`.

## What Changes

```
 verify.mjs run ──writes "tests running" report at once──► reviews, findings, docs sync, scenario links
      │                                                     recorded while the tests run
      ▼
 policy tests: test, test:integration, + type check, lint, browser tests (when the script exists), build (offered)
      │
 end of run: re-read the report, keep everything recorded meanwhile, save
      │
 same code as a passing run? ──► tests reused, not run again
```

- **Recording during the run.** `verify.mjs run` writes the report before the tests start, marked "tests running". Findings, reviews, scenario links, the docs sync and the OK can be recorded from then on. The run merges them in when it ends, so nothing is wiped. A report left "running" never passes.
- **One run per round.** A re-run on the same code as the last passing run reuses its test results, unless `--fresh` is given. The docs sync refreshes the open-decisions line itself, so it needs no new run. A code finding with no severity is `medium`.
- **More checks in the web-ui policy.** The type check and browser tests run when the project has the script, and a failure blocks. Lint runs the same way, as advice. The build is offered once on changes that add a dependency or touch config files or pages, and a failed build blocks.
- **CI after the push.** `/kit:close` reads the CI result of the pushed commit through `gh`, says when it is red, and offers to wait while it runs.
- **Security review only when it matters.** Verify works out whether the change touches login, permissions, stored data, uploads or the API, or was rated safety high. If not, the report records the security review as "not needed" with the reason.
- **Fix all means all.** After "fix all", the open findings are listed by id, and each one is fixed and resolved, or kept with a reason, before verify runs again.
- **Test first for bug fixes.** A routing rule: a bug fix starts with a test that fails on the old code, or says why a test isn't practical.
- **Spec review per task group.** A new safeguard, recommended at high risk or with 5 or more task groups. During apply, the spec reviewer checks each finished group's diff.
- **BREAKING (kit-internal):** the `subagents` safeguard and `--subagents-why` are removed, with the Superpowers wiring in `/kit:ready` and the routing block. A design.md that already chose `subagents` still reads and verifies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quality-gates`: recording while the tests run, reuse on the same code, security review only when needed, fix all checked, new HARD items for the type check, browser tests and build.
- `toolkit-registry`: test policy commands that run only when the script exists, and the new web-ui commands.
- `build-readiness`: the subagents safeguard replaced by the spec review per task group.
- `skill-routing`: the Safeguards rule builds with group reviews, not Superpowers. New rules for test-first bug fixes and "fix all".
- `change-close`: the CI result of the pushed commit.

## Impact

- Scripts: `plugins/kit/scripts/verify.mjs`, `close.mjs`, `ready.mjs`, `lanes.mjs` (routing block), `setup.mjs` (registry validation of the policy).
- Skills: `verify`, `close`, `ready`. Agent: `kit:spec-reviewer` (used during apply too).
- Registry: `toolkit.yaml` web-ui policy and the Superpowers entry's text, then `npm run registry`.
- Tests: `plugins/kit/scripts/*.test.mjs` for each script, evals for the changed skills, the smoke test.
- Projects re-synced with the kit get the new routing block. Not touched: the archive gate hook and worktree setup (M36).
- `gh run list --commit` and its JSON fields: checked against the `gh` manual during apply (unverified now).
