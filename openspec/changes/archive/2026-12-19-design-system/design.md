# Design

## Context

- See proposal.md for why. Trial evidence: `evals/trials/design-system-trial.md`.
- The kit's pattern: a skill does the judging and asking, and a zero-dependency script does the facts and the file writes (`visual.mjs`, `ready.mjs`, `loose-ends.mjs`).
- `/kit:ready` already decides "this change touches UI" from the files `design.md` and `tasks.md` name (`ui-review` safeguard), and `visual.mjs classify` sorts a path into UI or not. A word alone never counts.
- `/kit:verify` already runs `/impeccable critique` and `/impeccable audit` on the change's UI files when `ui-review` is chosen, and records findings with `verify.mjs finding --source ui`. The audit's checklist covers hard-coded colours and inconsistent tokens (Impeccable `reference/audit.md`).
- Impeccable's launcher lives in the project (`.claude/skills/impeccable/scripts/impeccable`, `impeccable.cmd` on Windows). `impeccable design-lookup <term>` searches DESIGN.md and prints matching entries with their line number. It worked run from another folder with the project as the working folder (trial).
- Google's DESIGN.md spec: an unknown section is kept, not an error. A component may name its source with a code span `` `@<path>` `` resolved from DESIGN.md's folder. Its linter reports a missing target as `broken-ref` (trial, `@google/design.md` 0.5.0).
- `loose-ends.mjs add` takes `--text --kind --origin [--tags]`. Kinds include `cleanup`, origins include `review` and `verify`.

## Goals / Non-Goals

**Goals:**
- Facts in a script with tests: the component list, the shortlist, the DESIGN.md checks, the Reuse section.
- Reuse first and the design check ride on the UI detection and the UI review that already exist.

**Non-Goals:**
- Merging components. That's later work, one change each, started from the loose ends.
- A component lookup of our own, Storybook, or a style shared across projects (M31).
- Downloading Google's linter. It's used only when the project already has it.

## Decisions

- **D1 Skill judges, script reports.** New `design-system.mjs` with commands, each with `--dir` and `--json`:
  - `components`: every exported PascalCase component in UI files (by `visual.mjs classify`, tests excluded), with its file, prop names, imports, line count and whether it has its own arrow-key handling.
  - `shortlist [--files a,b]`: groups from the signals in D2, minus kept-apart pairs. With `--files`, only groups that include one of those files (verify).
  - `check`: DESIGN.md facts. Components entries without an `@` reference or over 5 lines, stale references (D6), the kept-apart lines, and the prose word count.
  - `reuse --change <name> --text-file <f>`: writes or replaces the Reuse section of the change's `design.md`.
  - `lookup --term <t>`: runs Impeccable's `design-lookup` through the project's launcher (`.cmd` on Windows) and passes its output through. A missing launcher is an error with the install line.
  - Alternative: the skill searches the code itself each time. Rejected: not testable, and the trial showed names alone miss groups.
- **D2 Shortlist signals.** Two components are linked when either of these holds:
  - they share at least 3 prop names, not counting common ones (`children`, `className`, `style`, `id`, `onClick`, `ref`, `key`, `aria-*`, `data-*`), or 2 that make up at least half of the smaller one's props (small components share few props: this found the two title editors);
  - both have their own arrow-key handling (`ArrowLeft` and `ArrowRight` in the file).
  - Never linked: two components in one file, a pair where one imports the other (a parent passing its props to a child), framework route files (`page`, `layout`, `error` and the like), kept-apart pairs, and pairs named together in an open design-system loose end (already answered "same thing" or "variant").
  - Every member of a group links to every other member, strongest links first, so groups can't chain. The script returns every candidate, strongest first. The agent judges them and shows the user the 10 biggest of those it keeps.
  - Calibrated on the Acme copy (task 3.1): 14 candidates from 332 components, both known cases found, and the agent kept 3 in the token trial.
  - Imports alone don't link: nearly every component imports the same base controls.
  - jscpd was trialled and dropped: it found pasted code, but none of the known near-copies.
- **D3 "Kept apart on purpose" is parsed by its file names.** Each line names files in code spans. Every pair of files on one line is kept apart. The script reads the section by its heading, the last one in DESIGN.md.
- **D4 Merges go to loose ends.** One `loose-ends.mjs add` per group: `--kind cleanup`, `--origin review` from the first run or `--origin verify` from verify, `--tags design-system`, and text naming the files and the one to keep or build on.
- **D5 The design check lives inside the UI review at verify.** It runs when `ui-review` runs and DESIGN.md exists: `shortlist --files <changed UI files>` and `check`. Findings use `verify.mjs finding --source ui`.
  - Alternative: its own verify step for every UI change. Rejected: two switches for one concern, and `ui-review` is already recommended for every change that names UI files.
  - When `ui-review` is dropped, the report says the design check didn't run (user, ready 2026-12-19). This narrows the PRD's "Given a UI change" to UI changes with the UI review.
- **D6 Stale references: own check first, the linter when present.** `check` tests each `@` path against the files on disk. When `node_modules/.bin/designmd` exists, `check` runs it and adds its `broken-ref` findings and errors, ignoring `orphaned-tokens` and `missing-primary` (both noise in the trial). It never runs `npx` to download it.
  - Alternative: always run the linter through `npx`. Rejected: a download per run, and the kit stays zero-dependency.
- **D7 Reuse section like Safeguards.** `## Reuse` in `design.md`, one line per component (`name`, `` `@path` ``, use or extend), plus accepted near-copies with the reason. Written only through `reuse`, so a second ready run replaces it. A declined first-run offer writes the line "No reuse list: first run declined (<date>)", which ready reads to not offer again.
- **D8 Reuse first uses ready's existing UI test.** The same files that recommend `ui-review` trigger reuse first. For each planned UI file, the agent picks search terms from the task text (the thing being built) and runs `lookup`, then `shortlist --files` for planned files that already exist.

## Risks / Trade-offs

- [The shortlist misses copies that share no props] → The agent still judges the components the change touches, and a missed copy found later is sorted like any other. A structure-matching tool can be trialled later.
- [Too many groups on a big app] → Calibrate the thresholds on the Acme copy. The first run can be scoped to one folder (`--files` with a folder).
- [Impeccable changes `design-lookup`'s output] → `lookup` passes the output through without parsing it, and the skill falls back to reading DESIGN.md when the launcher is missing. The tool review reads Impeccable's release notes.
- [DESIGN.md grows] → `check` reports long entries and the word count, and the first run shows the count before and after.

## Migration Plan

- Ships in kit 2.4.0 with the plugin. No project re-sync is needed: the change is skills and a script.
- Existing DESIGN.md files keep working. Entries without `@` references are reported by `check` and offered for the first run, never rewritten on their own.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-19. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | Three specs change (new design-system, build-readiness, quality-gates) and the ready and verify skills every project uses |
| Undo | low | Everything is in the repo. The trial writes only to the throwaway Acme copy in ../temp |
| Safety | low | No secrets, permissions, blocking hooks, user data or network writes. The linter is never downloaded |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec

<!-- kit-safeguards-data {"date":"2026-12-19","ratings":{"reach":{"level":"medium","why":"Three specs change (new design-system, build-readiness, quality-gates) and the ready and verify skills every project uses"},"undo":{"level":"low","why":"Everything is in the repo. The trial writes only to the throwaway Acme copy in ../temp"},"safety":{"level":"low","why":"No secrets, permissions, blocking hooks, user data or network writes. The linter is never downloaded"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]} -->
