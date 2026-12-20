# Design

## Context

See proposal.md for the why. The current code, read on 2026-12-19 at kit 2.4.0:

- `verify.mjs run` reads the old report at the start, runs every policy command (up to 15 minutes each), and writes the whole report once at the end. That causes both Acme dead ends: a `finding` call before the first report fails with "no report yet" (D1), and a `finding` or `reviewed` call during a re-run is lost when the run saves the state it read at the start (D2).
- Every other command (`finding`, `reviewed`, `scenario`, `docs-sync`, `resolve`, `ok`, `browser`) does read, change, save on the same file.
- The archive gate (`hooks/archive-gate.mjs`, owned by M36) treats any status but `pass` and `overridden` as failed and prints the HARD items. This change doesn't edit it.
- The web-ui policy (`toolkit.yaml` `project_types`) is a list of `{ script, required }`.
- Safeguards live in `ready.mjs` (`SAFEGUARDS`, `recommend`) and in a data comment that `verify.mjs` reads through `safeguards-data.mjs`. The routing block text is in `lanes.mjs` `qualityGatesSection`.
- `close.mjs` gives facts and the summary and never changes anything. The skill does the push.

## Goals / Non-Goals

**Goals:**
- No new data files. Everything stays in `verify.md`'s data comment, `design.md`'s Safeguards comment and `apply.md`.
- Old reports and old Safeguards keep working.

**Non-Goals:**
- Running test commands in parallel. It would save time, but output and timeouts get harder to read. Left for later if rounds are still slow.
- Locking the report file. See D1 for why a re-read is enough.

## Decisions

### D1. The run writes first and merges last

`run` saves a report with `running: true` and a HARD item `T:running` ("the tests haven't finished: run verify again if it was stopped") before the first command. At the end it reads the file again and builds the new state from that copy. The run owns only: `tests`, the items it generates (tests, untested files, policy, decisions, earlier report, scenarios, UI context, browser hint, OK, security need), `scenarioCheck`, `date`, `commit`, `code`, `type`, `webUi`, `safeguards`. Everything else comes from the fresh copy: findings, reviews, scenario links, docs sync, resolved, kept, overrides, OK, browser check.

- `result()` returns `running` while `running` is set. The gate's existing message then reads "verify failed for x (the tests haven't finished...)", which is right without touching the hook.
- **Alternative: a lock file.** Rejected. A crashed run would leave a stale lock, and the window between the re-read and the write is milliseconds while the agent's commands are seconds apart.

### D2. Reuse test results on the same code

Before running anything, `run` compares the code fingerprint (`codeTree`, already used by the gate) with the last report's `code`. When they match, the last run wasn't `running`, all required tests passed, and the policy's script list is the same, it copies the old `tests` rows with `reused: <date>` and runs nothing. `--fresh` always runs. The report's Tests section says "reused from <date> (same code)".

- **Alternative: compare commits.** Rejected for the same reason the gate moved to fingerprints: uncommitted but verified code would always re-run.
- Settled at verify (security finding S1): verify.md is committed, so anyone with the branch could write a pass into it. Reuse and the yes to the build are read only from this machine's own record, `.kit-tmp/verify-<change>.json` (git-ignored, never trusted when git tracks it). A fresh clone runs the tests once. The record also keeps each test's time, for `/kit:health`.
- Settled at verify (X1, X2): a second run while one is going is refused (the first run's process id is in the report). An error after the tests ends the run with a HARD `T:error` item, not a report that looks stopped.

### D3. Policy commands: other names, when present, when offered

A policy entry becomes `{ script, also?: [names], when?: always | present | offered, required }`. `when` defaults to `always`, so the `none` policy and old registries don't change.

- `present`: the first of `script`/`also` found in `package.json` runs. None found: no row, no item.
- `offered`: runs only with `run --with <script>`. Otherwise the run checks the signals for it and prints `offer: build (adds <pkg>; changes next.config.ts)`. The skill asks once. Signals for the build: dependencies added (the `docsScan` comparison), config files changed (`*.config.*`, `tsconfig*.json`, `package.json`), pages added or changed (the existing `PAGE` pattern). The script knows only `build` gets signals. Any other `offered` command runs only on `--with`.
- The web-ui policy: `test` (required), `test:integration` (optional), `typecheck` also `type-check`, `check-types` (required, present), `test:browser` also `test:e2e`, `e2e` (required, present), `lint` (optional, present), `build` (required, offered). Script names are a first guess, checked against Acme's `package.json` during apply.
- `tools/validate-registry.mjs` accepts the new fields and rejects an unknown `when`.
- Settled during the build (group 2 spec review): the run prints the offer on every run until the user answers, and the skill asks once. A yes (`--with build`) sticks for the rest of the change, so a failed build is run again rather than dropped. `--skip build` is refused while the last build failed. A no stops the offer for the change.

### D4. Security review need, worked out by the run

The run matches the changed files (the list it already builds) against one pattern for login and sessions, permissions, stored data (db, migrations, schema, storage, supabase, prisma, drizzle), uploads, API routes (`api/`, `route.*`, `server`), middleware and env files, and reads the Safeguards' safety rating.

- **Not needed:** it records `reviews.security = { how: 'not needed', note: 'no login, permission, data, upload or API files' }`, unless a review was already recorded as `ran` or `substitute`.
- **Needed:** it clears an earlier `not needed`, and the report shows the files that made it needed.
- `reviewed --how ran` still works on a `not needed` change (the user asked).
- The agent can't record `not needed` itself, so the judgment stays in one place.
- Settled during the build (group 3 spec review): the path is read as words, so camelCase (`useAuth`), route groups (`(auth)`) and SvelteKit files (`+page.server.ts`) match. Only real test files are left out. An empty file list (no git, nothing found) means needed. The need is worked out before the tests start, so an old `not needed` never stands during a run. Git-ignored env files (`.env.local`) never show up in the changed files, so verify also looks for ignored `.env` files changed since the branch started (by file time against the base commit). That is a best guess: a file touched without a real change counts too.
- **Alternative: let the agent decide.** Rejected. It's the kind of call that slides toward skipping, and a pattern is easy to tune.

### D5. Fix all: `open` and `keep`

- `verify.mjs open` lists the open review findings (security, code, spec, probe, UI, browser) with id, level and text. Its exit code is 0 either way.
- `verify.mjs keep --item <id> --reason "..."` moves an advisory finding to a "Kept" list with the user's reason. A HARD one still needs `override`.
- The skill: on "fix all", take the `open` list and the round's loose ends, and fix and `resolve` each one or `keep` it. Run `open` again, and re-run verify only when it is empty. The routing rule says the same for fix-all outside verify.
- **Alternative: make `run` refuse while findings are open.** Rejected. Verify's first run always has open findings, and the script can't know the user said "fix all".

### D6. Small recording fixes

- `docs-sync` recomputes the `O:decisions` item, so the skill's "re-run step 2 so the report shows open decisions" goes away.
- `finding --source code` without `--severity` records `medium` and prints "severity not given: recorded as medium".
- The skill text says to start `run` in the background first, then do the reviews and the docs sync while it runs.

### D7. Spec review per task group replaces subagents

- `ready.mjs`: the `subagents` safeguard is replaced by `group-review` ("spec review after each task group"). `recommend` adds it when a rating is high, or when `tasks.md` has 5 or more `## ` groups, and the reason is stored as `groupWhy` ("6 task groups"). The script counts the groups itself.
- `--subagents-why` and `--choice subagents` fail with "subagent builds were removed in 2.5.0: use group-review".
- An old Safeguards comment that lists `subagents` still parses. It renders as "build with subagents (no longer used)", and verify ignores it.
- **Routing rule (apply):** with `group-review` chosen, after the last task of each group the agent:
  1. takes the group's diff (`git diff <commit at group start>` plus new files),
  2. dispatches `kit:spec-reviewer` with the change name, the group's title and the diff,
  3. fixes the findings it accepts, and lists the rest for the user,
  4. adds one line to `apply.md` under "Group reviews" (group, findings, fixed).

  Verify's whole-change spec review still runs when `spec-review` is chosen.
- The `kit:spec-reviewer` agent's description and the routing text drop "only from /kit:verify".
- Superpowers wiring removed: the install offer in the ready skill, "Subagents chosen: build with Superpowers" in the routing block, the toolkit entry's `reason` and comment. The entry and its verdict history stay (status dropped).
- **Alternative: keep subagents as an option.** Rejected by the 2026-12-19 review: used 2 times in 66 changes, never run.

### D8. CI at close: a read-only `ci` command

`close.mjs ci --dir . [--commit <sha>]` does the following:
1. Finds `gh` through `locate.mjs`, and checks that the push remote's URL is on github.com.
2. Runs `gh run list --commit <sha> --json databaseId,name,workflowName,status,conclusion,url`.
3. Returns `{ state: failed | running | passed | none | unchecked, runs, why }`.

The skill runs it after a successful push. On `running` it offers once to wait. On a yes it runs `gh run watch <id> --exit-status` in the background and reports the result. `close.mjs summary --ci` reads CI itself, on the remote close pushed to, and puts a failed CI first. The `gh` flags and JSON field names were checked against gh 2.106.1's help (2026-12-19). Settled during the build (group 6 spec review): a workflow run more than once counts by its newest run, runs that were only cancelled or skipped give "no result" (not passed, not failed), and an answer from gh that isn't a list of runs means "not checked".

### D9. Test first: a routing rule only

A rule in the routing block, with no script. A `resolve --test` field was considered, and left out to keep resolving cheap. The rule covers bugs found outside verify too (S6 on Acme), which a verify field wouldn't.

## Risks / Trade-offs

- [A run killed between its first and last write leaves `running`] → The report says to run again, and the gate blocks with a clear reason. The next run replaces it.
- [The security pattern misses a risky file name] → The run lists the files it matched, the user can ask for the review, and the pattern lives in one constant that is easy to widen.
- [Browser tests already red on `main` block every change] → Override with a reason, and a loose end to fix `main`. The report names the failing command, so it's clear.
- [Reuse hides a flaky test] → Reuse only follows a pass. `--fresh` is there when in doubt.
- [Projects with no type check script named like the list] → Nothing runs and nothing is reported. The names are tuned from Acme during apply.
- [Kit-internal BREAKING change to `ready.mjs` flags] → Only the ready skill calls them, and it is updated in the same change.

## Decisions from the readiness check

- Task 2.2 reads only the script names from Acme's `package.json`. Nothing in Acme changes, and only generic names are committed (D1 in decisions.md).
- The long Safeguards requirement in build-readiness is split in this change, with the same meaning and every scenario kept (D2).
- This change builds the group review, so `ready.mjs` can't choose it yet. The user chose it anyway (2026-12-19): the spec reviewer checks each of the 7 task groups by hand during apply.

## Migration Plan

- Old `verify.md` reports have no `running` and no `reused` fields and read as today.
- Old `design.md` Safeguards with `subagents` still parse (D7).
- Projects get the new routing block on their next `/kit:start` re-sync.
- Rollback: revert the commits. No data outside the repo changes.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-19. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | changes script flags (ready.mjs --subagents-why, verify.mjs run), the verify report's status values and the routing block other projects get |
| Undo | low | everything is in this repo, a revert undoes it |
| Safety | high | changes what the archive gate blocks on (running state, new HARD items) and when the security review runs |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge

<!-- kit-safeguards-data {"date":"2026-12-19","ratings":{"reach":{"level":"high","why":"changes script flags (ready.mjs --subagents-why, verify.mjs run), the verify report's status values and the routing block other projects get"},"undo":{"level":"low","why":"everything is in this repo, a revert undoes it"},"safety":{"level":"high","why":"changes what the archive gate blocks on (running state, new HARD items) and when the security review runs"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"]} -->
