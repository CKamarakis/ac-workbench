# Design

## Context

`securityNeed(changed, safeguards)` in `verify.mjs` decides whether the security review runs (faster-verify D4). It reads file names only. L53 lists what it misses. The run computes it twice: before the tests start, and at the end.

## Decisions

### D1. More words in the file-name pattern

Add to `SECURITY_PATHS`, read as words like the rest (camelCase split, route groups as folders):
- payments: `payment(s)`, `billing`, `stripe`, `checkout`, `webhook(s)`
- browser security: `cookie(s)`, `cors`, `csrf`, `jwt`, `crypto`, `security`
- admin: `admin`
- CI and deploy: anything under `.github/workflows/`, a `Dockerfile` (any suffix), `docker-compose` or `compose` YAML files

The "not needed" reason grows to name the new kinds, so a reader knows what was checked.

### D2. New packages, by comparing `package.json` with the base commit

For each changed `package.json` (any folder), read the base version with `git show <base>:<path>` and the working copy from disk. A name in `dependencies`, `devDependencies`, `optionalDependencies` or `peerDependencies` that wasn't in any of them at the base is new (with no base, HEAD is the comparison). Paths are read from the repo's top folder, so a project in a subfolder works, and a symlinked `package.json` is not followed. A file that didn't exist at the base makes all its dependencies new. A version bump of an existing package is not new (Dependabot-style updates are M21's job). Unreadable JSON on either side counts as needed, with the reason "couldn't read package.json", because a missed review is the costly mistake (D4).

### D3. Risky code, from the lines the change adds

Read the added lines from the whole `git diff -U0 <base>`, with fixed `a/` and `b/` prefixes and unquoted names whatever the user's git settings, and keep the changed code files. No paths go on the command line, so a long list can't fail on Windows and file names aren't read as pathspecs. Add the full text of untracked code files up to 200 KB each. A larger one is named as too big to scan, and a diff git can't give makes "couldn't scan the added lines": both mean needed. Lines starting with `+` count, `+++` headers don't. Match one pattern: `child_process`, `execSync(`, `spawnSync(`, `eval(`, `new Function(`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `document.write(`.

- **Code files only:** the same exclusions as the file check (plan folders, knowledge, `.claude`, Markdown, test files), plus lockfiles.
- **Bare `exec(` is left out:** `regex.exec(` is everywhere and would make every change "needed". `child_process` catches the import that shell commands need.
- **Alternative: parse the code.** Rejected: zero-dependency scripts, many languages, and a word match is enough to ask for a review that a person then judges.

### D4. One reason line

`why` lists the kinds that fired, in this order: safety rated high, files, new packages, risky code. Each names at most 5 items, then "and N more". The parts are separated by full stops, not semicolons.

### D5. Where the new inputs come from

`securityNeed(changed, safeguards, extra)` takes an optional `{ newPackages, riskyCode }`. Two exported helpers compute them, `newPackages(dir, change, changed)` and `riskyCode(dir, change, changed)`, so tests can call `securityNeed` without git. `run` calls both helpers in the two places it computes the need today.

## Risks

- **More reviews than before.** `security` and `crypto` are broad words. That's accepted: the trigger was built to err towards a review (D4).
- **A big diff is read twice per run.** `-U0` keeps it small, and only code files are read.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-20. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | Every kit project's verify uses this trigger |
| Undo | low | One function and a pattern, reverted with one commit |
| Safety | medium | A missed trigger skips a security review, but the reviews still run on request |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec
- **Chosen:** scenario-to-test check, review against the spec

<!-- kit-safeguards-data {"date":"2026-12-20","ratings":{"reach":{"level":"medium","why":"Every kit project's verify uses this trigger"},"undo":{"level":"low","why":"One function and a pattern, reverted with one commit"},"safety":{"level":"medium","why":"A missed trigger skips a security review, but the reviews still run on request"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","spec-review"]} -->
