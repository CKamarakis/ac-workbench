# Design

## Context

See proposal.md (Why). Current state, checked in the code on 2026-11-27:

- `plugins/kit/scripts/start-plan.mjs:263` plans `openspec init --tools claude`. On 2.1+ that installs skills globally in a new repo ([2.1 notes](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.1.0)).
- `start-plan.mjs:115` `openspecSkillsVersion()` reads `generatedBy:` from `.claude/skills/openspec-*/SKILL.md`. 2.x strips that line from installed skills (`stripVolatileFrontmatter` in `src/core/shared/skill-generation.ts`, v2.2.0, read in source, **unverified** in practice), so the check returns null and never offers an update.
- `/opsx:*` names live in the lane owners in `toolkit.yaml` (generated into `plugins/kit/data/toolkit.json`), in the routing block built by `lanes.mjs`, in `status.mjs`/`explore.mjs` output text, the `explore-reminder.mjs` regex (`NEXT_STAGE`, line 9), seven kit skills, tests, evals, smoke and docs.
- OpenSpec CLI commands the kit calls (`list --json`, `status --json`, `instructions`, `validate`, `archive`) are not listed as changed in the 2.0-2.2 notes ("the workflows themselves haven't changed"). **Unverified** until the trial and smoke run.
- OpenSpec's own `docs/` folder at v2.2.0 still describes `/opsx` (issue #2245), so release notes, the upgrade guides and v2.2.0 source are the reference, not `docs/`.

**Trial findings (2026-11-27, OpenSpec 2.2.0 via npx, Windows, `../temp/openspec2-trial-2026-11-27`):**
- `openspec init --scope project --tools claude` wrote 9 skills (the machine's profile, including the `openspec` router) to `.agents/skills/` and real copies (not links) to `.claude/skills/`, plus `.agents/skills/.openspec-target` (`claude own-files`). Nothing changed under `~/.claude/skills` or `~/.agents` (listings before and after were identical).
- The router's `references/` folder **was** copied into `.claude/skills/openspec/references/` on Windows (the copy-fallback risk didn't happen).
- No installed `SKILL.md` has `generatedBy` (0 of 18), so the old version check would return null, as expected.
- `init` did **not** write `skillsScope` to `openspec/config.yaml`. In 2.2.0 the key is written only when the user answers "Keep in this project" in an interactive `openspec update` (`src/core/update.ts:220-235`, `project-skills-scope.ts`). It only stops that question being asked again; skills stay in the project without it. The kit writes the key itself (task 2.2), which is the documented way to record the choice (upgrade-2-1).
- On a copy of this repo (`../temp/ac-workbench-copy-2026-11-27`), a non-interactive `openspec update` (exit 0) added the 13 `.agents/skills/` files, updated the 8 `.claude/skills/openspec-*` skills, added the router with its references, and removed the 8 `.claude/commands/opsx/*.md` files (the folder is gone). No other skill (e.g. Impeccable) changed, nothing changed in the home folders, and `skillsScope` wasn't written (non-interactive, as above). Afterwards `list --json`, `status --json`, `instructions apply --json` and `validate --all` (21 passed) worked; `archive` keeps its flags (`-y`, `--skip-specs`, `--json`).

## Goals / Non-Goals

**Goals:**
- The kit works on OpenSpec 2.2.0 with skills per project, and `npm run smoke` passes on it.
- Kit projects still on 1.x are brought to 2.x by `/kit:start` re-sync, on the user's yes.

**Non-Goals:**
- Supporting both 1.x and 2.x names at once.
- Step chaining in `/kit:next`; the kit's archive gate missing a skill-driven archive (a separate loose end); using OpenSpec's `openspec-verify-change` (`/kit:verify` keeps that job).
- Rewriting archived changes, eval run records or knowledge history.

## Decisions

- **D1 Literal 2.x skill names, no compatibility layer.** The kit names `/openspec-propose` etc. directly. Lane owners in `toolkit.yaml` stay the one place `/kit:next` reads them from. *Alternative:* name the `/openspec` router everywhere. Rejected: the router's answer skips kit steps, and literal names are testable.
- **D2 Scope locked three ways.** `--scope project` on every `openspec init` the kit plans; `skillsScope: project` in `openspec/config.yaml` (key from `src/core/project-skills-scope.ts`, not in the docs: **unverified** beyond source and trial); this repo commits it too. *Alternative:* the `OPENSPEC_SKILLS_SCOPE=project` env var. Rejected: undocumented, and it doesn't travel with the repo.
- **D3 Skills check through OpenSpec's dry run.** Re-sync runs `openspec update --dry-run --json` and offers `UPDATE openspec-skills` when it reports changes. *Alternative:* compare skill file contents ourselves. Rejected: duplicates OpenSpec's own logic. The JSON shape is learned in the trial (task 1) before the parser is written.
- **D4 Router ownership in the routing block.** One rule in the block `lanes.mjs` generates: next/status questions go to the kit skills; the router keeps plain OpenSpec requests. One eval case checks "what's next?" picks `/kit:next`. The router can't be removed by profile ([2.2 notes](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.2.0)), so the kit doesn't try.
- **D5 Rename by explicit map, not find-and-replace.** Eight names gain `-change` (new, continue, ff, update, apply, verify, archive, bulk-archive); `sync` becomes `openspec-sync-specs`. A small script applies the proposal's table and fails on any unmapped `/opsx:x`; then a grep for `opsx` outside history must be empty (bare mentions like "the `/opsx:` commands" are fixed by hand).
- **D6 Trial before edits, copy before this repo.** 2.2.0 is tried in a new folder under `../temp` (the temp folder next to this repo) and `openspec update` on a copy of this repo, before anything in the kit changes (project rule: never test on real projects).

- **D7 Trial through npx; global install only at the smoke run** (user, 2026-11-27, ready D1). Other projects on the machine (Acme) stay on 1.14.3 until the kit is ready for 2.x, and rollback before task 6.1 is just "stop using npx".
- **D8 Reminder for projects on old OpenSpec skills** (user, 2026-11-27, ready D2). When a project still has 1.x OpenSpec skills or `/opsx:` command files, `/kit:next` adds one line: re-sync with `/kit:start` to get the `/openspec-*` skills. It never blocks and is never the next step itself. Detection is by files on disk (`.claude/commands/opsx/` present, or `openspec-*` skills with no `openspec` router skill), so it needs no CLI call.

- **D9 Dry-run check is guarded and never stops the re-sync** (user, 2026-11-27, ready D3). Skip it when the CLI is older than tested (1.14.3 has no `--dry-run`; the CLI-older warning covers it). Run it with no stdin and a time limit (about 30 s) so a prompt can't hang it. Any error, timeout or unreadable output becomes one "Couldn't check OpenSpec skills" line with the first error line and the manual command; it writes nothing. A future output-shape change shows up in the tool review's smoke run.

- **D10 Kit 2.0.0, OpenSpec 2.1+ required, no 1.x fallback** (user, 2026-11-27, during apply). The rename makes the kit incompatible with OpenSpec 1.x, so this ships as kit **2.0.0**. Found in the evals: 1.14.3 rejects `--scope` ("unknown option"). Instead of falling back to a plain init, the starter doesn't plan `openspec init` below 2.1 (the first version with `--scope`). It says this kit version needs OpenSpec 2.1 or newer (tested 2.2.0), to finish open OpenSpec changes before updating, and gives the install command. The `/kit:next` reminder (D8) says the same about open changes. The same message goes in the CHANGELOG and README. Between 2.1 and the tested version, the normal "older than tested" warning applies. The reports feature and the full README refresh for 2.0 come as later changes (user).

## Risks / Trade-offs

- [Two OpenSpec installs on one machine (a Node version manager such as fnm, and `%APPDATA%\npm`)] → `npm i -g` installs into whichever npm comes first on PATH, so the other copy stays old, and the kit uses the first `openspec` on PATH. Found in task 6.1; both copies were updated to 2.2.0. A `/kit:setup` check that names both is a loose end.
- [The global CLI upgrade affects every project on the machine, including Acme on 1.x] → Acme keeps working on its 1.x skill files until its own re-sync; its `/opsx` command files stay until `openspec update` runs there. Rollback: `npm i -g @fission-ai/openspec@1.14.3`.
- [Windows: skills are copies, not links, without Developer Mode; the copy fallback may skip the router's `references/`] → trial checks `.claude/skills/openspec/references/`; if missing, note it and report upstream, the router still loads.
- [`openspec update` overwrites edited OpenSpec skill folders] → none of this repo's `openspec-*` skills are edited by hand (check with `git diff` before the update); custom rules stay in `config.yaml`.
- [Router description beats the routing line in practice] → the eval case shows it; if it fails, strengthen the line or add the kit skills' trigger words, before archive.
- [Open upstream bug #2289: sync-specs overwrites an existing ADDED requirement] → this change's deltas use MODIFIED for existing requirements; watch the archive output.
- [2.x is two weeks old; few issues reported] → hold at 1.14.3 is the fallback; nothing in this change is released until smoke passes.

## Migration Plan

1. Branch `openspec-2-migration` (done). Trial through `npx @fission-ai/openspec@2.2.0`; the machine CLI stays 1.14.3 until the smoke run (D7).
2. Trial in `Projects\temp\openspec2-trial-<date>`: `openspec init --scope project --tools claude`; check home skill folders untouched, `config.yaml` key, `references/`, `generatedBy`, `update --dry-run --json` output, and the skills listed in Claude Code.
3. Copy of this repo: `openspec update --dry-run --json`, then `openspec update`; diff.
4. Kit edits (tasks 2-6), then `npm test`, `npm run evals`, `npm run smoke`.
5. `openspec update` in this repo; commit `.agents/`, `.claude/` and config together.
6. `reviewed_version: 2.2.0`, `npm run registry`, plugin.json + CHANGELOG bump. Merge when the user says.

Rollback at any step before 6: reinstall 1.14.3 and drop the branch.

## Open Questions

- ~~Exact JSON shape of `openspec update --dry-run --json`~~ Answered by the trial (2.2.0): `{"changes": [{"path", "action", "tool"}], "notes": [], "failures": []}`, exit 0, about 3 s. Current skills give `"changes": []`; one edited skill gives one entry (`action: "update"`, `tool: "claude"`). The check treats a non-empty `changes` as "skills out of date", and a non-empty `failures`, a non-zero exit or unparseable output as "couldn't check" (D9).

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-11-27. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | Changes contracts others rely on: skill names in routing and suggestions, openspec init flags, the explore-reminder hook pattern; lanes.mjs has 8 importers, start-plan.mjs 5 |
| Undo | high | Task 6.1 installs the OpenSpec CLI machine-wide (outside the repo); rollback npm i -g @fission-ai/openspec@1.14.3; the rest reverts with git |
| Safety | low | No secrets, permissions or user data; the only hook touched (explore-reminder) adds a line and never blocks |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge

<!-- kit-safeguards-data {"date":"2026-11-27","ratings":{"reach":{"level":"high","why":"Changes contracts others rely on: skill names in routing and suggestions, openspec init flags, the explore-reminder hook pattern; lanes.mjs has 8 importers, start-plan.mjs 5"},"undo":{"level":"high","why":"Task 6.1 installs the OpenSpec CLI machine-wide (outside the repo); rollback npm i -g @fission-ai/openspec@1.14.3; the rest reverts with git"},"safety":{"level":"low","why":"No secrets, permissions or user data; the only hook touched (explore-reminder) adds a line and never blocks"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok"]} -->
