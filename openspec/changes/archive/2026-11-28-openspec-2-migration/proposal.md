# Proposal

## Why

OpenSpec 2.0 removed the `/opsx:*` commands, and 2.1 installs skills globally by default ([2.0 notes](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.0.0), [2.1 notes](https://github.com/Fission-AI/OpenSpec/releases/tag/v2.1.0)). The kit still names `/opsx:*` about 150 times and runs `openspec init --tools claude`, so on 2.x its next-step suggestions point at commands that don't exist and `/kit:start` would put the skills at user scope, breaking roadmap principle 2 (tools per project). Found in the 2026-11-27 tool review; the user chose to migrate now (drift log, 2026-11-27).

## What Changes

- **BREAKING (for kit users on OpenSpec 1.x):** every `/opsx:*` name in the kit's skills, hooks, scripts, routing block, registry, specs, evals, tests and docs becomes the 2.x skill name:

  | 1.x | 2.x |
  |---|---|
  | `/opsx:explore` | `/openspec-explore` |
  | `/opsx:propose` | `/openspec-propose` |
  | `/opsx:new` | `/openspec-new-change` |
  | `/opsx:continue` | `/openspec-continue-change` |
  | `/opsx:ff` | `/openspec-ff-change` |
  | `/opsx:update` | `/openspec-update-change` |
  | `/opsx:apply` | `/openspec-apply-change` |
  | `/opsx:verify` | `/openspec-verify-change` |
  | `/opsx:sync` | `/openspec-sync-specs` |
  | `/opsx:archive` | `/openspec-archive-change` |
  | `/opsx:bulk-archive` | `/openspec-bulk-archive-change` |
  | `/opsx:onboard` | `/openspec-onboard` |

  Source: [upgrade guide](https://openspec.dev/docs/upgrade-to-2). Archived changes, eval run records and knowledge history keep the old names.
- **OpenSpec skills stay in the project.** `/kit:start` runs `openspec init --scope project --tools claude` and makes sure `openspec/config.yaml` has `skillsScope: project`; this repo commits the same key. The kit never runs an OpenSpec command that would install skills globally.
- **Skills-version check replaced.** 2.x no longer writes `generatedBy` into installed skills, so the re-sync check that compares it with the CLI goes silent. The kit asks `openspec update --dry-run --json` whether the project's skills would change instead.
- **Router ownership.** OpenSpec 2.2's `/openspec` router also answers "where are we / what's next". The kit's routing block says `/kit:next` and `/kit:status` own those questions; the router handles plain OpenSpec requests. An eval case checks it.
- **Tested version.** `toolkit.yaml` records OpenSpec 2.2.0 as tested only after `npm run smoke` passes on it; the kit version and CHANGELOG are bumped.
- **Added at verify (user, 2026-11-28: the loose ends found go in this change):**
  - the archive gate also catches the archive skill's folder move;
  - `openspec/` without a config gets one;
  - step chaining in `/kit:next` ("verify then archive");
  - `/kit:setup` names two OpenSpec installs with different versions;
  - the private-words check works in worktrees;
  - the 5 long requirements are split so `--strict` passes;
  - the router eval is scored by one headless run.

```mermaid
flowchart LR
  A[Trial 2.2.0 in Projects/temp] --> B[openspec update on a copy of this repo]
  B --> C[Kit edits: scope, rename, version check, routing]
  C --> D[npm test, evals, smoke on 2.2.0]
  D --> E[openspec update in this repo]
  E --> F[reviewed_version 2.2.0, version bump]
```

## Capabilities

### New Capabilities
None. (Added at verify: new requirements in `repo-privacy` "Private words checked in worktrees" and `tool-setup` "Two OpenSpec installs named"; listed under Modified.)

### Modified Capabilities
- `project-starter`: init keeps OpenSpec skills per project (`--scope project`, `skillsScope: project`); the re-sync skills check uses OpenSpec's own dry run; first-step names and the "where the commands come from" line use the 2.x skill names.
- `skill-routing`: next-step suggestions, the explore and safeguards rules, and the ready-phase rule name the 2.x skills; the routing block gives `/kit:next` and `/kit:status` ownership over "what's next / where are we" next to the `/openspec` router.
- `quality-gates`: the routing rule and suggestion name `/openspec-archive-change` after `/kit:verify`.
- `build-readiness`: "never blocks" names `/openspec-apply-change`.
- `explore-record`: the save rule and the next-stage reminder hook match `/openspec-explore` and `/openspec-propose`.
- `prd-authoring`: the Ready-PRD and part handoffs name `/openspec-propose`.
- `project-status`: the first-steps line names `/openspec-explore`.
- `repo-privacy`: a worktree commit uses the main checkout's private-words list.
- `tool-setup`: setup warns when two OpenSpec installs print different versions.
- `quality-gates` (also): the archive gate covers moving the change folder into `archive/`.
- `skill-routing` (also): several named steps run in order through `/kit:next`.

## Impact

- Code: `plugins/kit/scripts/start-plan.mjs` (init command, skills check), `lanes.mjs`, `status.mjs`, `explore.mjs`, `hooks/explore-reminder.mjs` (regex), seven kit skills, the CLAUDE.md routing block template.
- Data: `toolkit.yaml` and generated `plugins/kit/data/toolkit.json`; `openspec/config.yaml`.
- Tests and evals: `tests/kit/*` (~44 refs), `evals/*/cases.yaml` (~14), `tools/smoke.mjs` (2), plus one new eval case for router ownership.
- Docs: README and `docs/` (~17 refs).
- This repo's own setup: `openspec update` moves skills to `.agents/skills/` with copies in `.claude/skills/` on Windows (unverified until the trial), and removes `.claude/commands/opsx/`.
- Users: kit projects still on OpenSpec 1.x get 2.x names from the kit; `/kit:start` re-sync offers `openspec update`. The machine CLI must be 2.2.0 (npm needs Node 22.20.0+; this machine has 24.22.2).
