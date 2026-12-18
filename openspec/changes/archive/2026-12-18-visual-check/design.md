# Design

## Context

- The kit steps into the workflow in two ways: rules in the routing block it writes into each project's CLAUDE.md (`lanes.mjs` `routingBlock`, "Quality gates" section), and its own skills with zero-dependency scripts.
- `project.mjs` `webUi(dir)` already says whether a project is web-ui. `/kit:ready` already decides "this change touches UI" from the files `design.md` or `tasks.md` name, never from a word alone.
- The browser check in `/kit:verify` already drives the app with the Playwright CLI, logs in with the test account named in `.env.local`, and saves screenshots. It stays as it is.
- The Playwright CLI (0.1.26) has `open`, `goto`, `resize <w> <h>` and `screenshot --filename --type png|jpeg|webp [--full-page]` (checked with `playwright-cli screenshot --help`).
- `/kit:close` runs after the archive and makes one commit of everything the close owns, then asks once before merging and pushing.

## Goals / Non-Goals

**Goals:**
- Ask once at the start of apply, only when the work has screens or it's unclear.
- Pictures at desktop and phone width, layout fixes, a local results page.
- Keep 1 to 3 small pictures per change, picked by the user, committed with the close.

**Non-Goals:**
- Mockups while planning (part 2) and pictures on the docs page (part 3).
- Replacing or changing the browser check in `/kit:verify`.
- Pictures for older changes, automatic before and after comparison.
- Projects that aren't web-ui.

## Decisions

- **D1 Working folder lives with the change.** Pictures and the results page go in `openspec/changes/<change>/visual/`. The `.gitignore` block gains `openspec/changes/**/visual/`, so the folder is never committed, and it moves with the change at archive, so `/kit:close` finds it in the archived folder without a lookup.
  - Alternative: a separate `.kit/visual/<change>/` folder. Rejected: it needs a mapping to the archived name and outlives the change.
- **D2 Pictures are JPEG at CSS pixels.** Desktop 1280×800 and phone 390×844, visible part of the page (`--full-page` only when the changed part is below the fold). No `--hires`. Zero dependencies means no resizing library, so size is set by the viewport and the format. The target was about 50 KB a picture. Measured on Acme (2026-12-18): phone 20 to 56 KB, desktop 52 to 126 KB on busy pages, over the target. The fallback (webp or a smaller desktop size) is still open.
- **D3 One question, decided by a script.** `visual.mjs offer --dir . --change <name>` returns `ask` or `no` with a reason:
  - `no` when the project isn't web-ui (`webUi`), or when `design.md` and `tasks.md` name files and none of them is a UI file.
  - `ask` when they name a UI file (pages, components, styles, or `ts`, `tsx`, `js`, `jsx`, `vue`, `svelte`, `css`, `html` under app, page or component folders), or name no files at all (unclear).
  - Tests and helpers count as unclear. A plan with no screen file that still mentions a page, screen, component, form, menu or similar in words gets `ask` too (verify V3), since missing a screen costs more than one extra question.
  - The routing rule tells apply to run it at the start and ask only on `ask`. Testable without a model.
- **D4 The skill does the looking, the script does the files.** `/kit:visual-check` drives the app (reuses a running dev server, else `npm run dev`, and stops only the server it started), logs in like the browser check, takes the pictures, reviews them, fixes layout mistakes and asks about taste. `visual.mjs` keeps a `manifest.json` (screens with desktop and phone files and a caption, fixes, mismatches), builds `index.html` from it (`visual.mjs page`) and prints its path. The skill opens it with the system's open command.
- **D5 Spec mismatches are reported, never fixed.** Only overlap, broken layout and cut-off text are fixed without asking (the user's answer to the PRD review). A mismatch goes on the page and in the summary, and the user decides.
- **D6 Keeping happens in `/kit:close`, before its one commit.** `visual.mjs list --dir . --change <archived folder>` lists working pictures. The user picks with one multi-select question. `visual.mjs keep --change <folder> --pick a.jpg,b.jpg` copies at most 3 into `<archived change>/pictures/`, and refuses more than 3 or a name that isn't in the working folder. The close commit includes them. Nothing is asked when `list` is empty.
  - Alternative: pick during the archive. Rejected: the archive is OpenSpec's own skill, and close already owns the one commit.
  - The PRD part says "when it's archived". The user confirmed close, which runs right after the archive (ready, 2026-12-18).
  - Only the final pictures are offered: the ones the manifest lists for each screen, not the before-fix ones (user's choice at ready). `list` reads the manifest, and `keep` refuses a name the manifest doesn't list.
- **D7 Public warning from the repository's visibility.** `visual.mjs visibility` asks `gh repo view --json visibility` (found through `locate.mjs`). `PUBLIC`, or no answer (no `gh`, no remote, not signed in), means the warning is shown. Only `PRIVATE` or `INTERNAL` skip it.
- **D8 Routing rule wording**, in the Quality gates section: "At the start of `/openspec-apply-change` in a web-ui project, run `visual.mjs offer`. On `ask`, ask once whether to run `/kit:visual-check` when the build is done. Run it before `/kit:verify`. The user can ask for it at any time."
- **D9 At most two fix-and-retake rounds per screen.** After the second retake, anything still wrong is reported on the results page and in the summary, not fixed. It keeps the picture tokens in check (user's choice at ready).
- **D10 Keep choice asked once, at the end of the check.** It offers Claude picks, ask at close, or keep none, with the public warning there, and `/kit:close` follows it (`visual.mjs keep-mode`). In the Acme trial the user didn't want to answer at every close, and right after the check they have just seen the pictures.
- **D11 Claude recommends, the page shows.** Up to 3 pictures with a reason each (`visual.mjs recommend`), at the top of the results page and sized like the rest, at most two to a row, each opening full size. In the trial the user couldn't see the pictures in the terminal and had to pick from file names.

## Risks / Trade-offs

- **Token cost of reading pictures** (about 1.5k tokens a picture, **unverified**), times screens, times retakes. Measured in the trial on Acme, and the user sets the limit from those numbers before release.
- **JPEG size may miss 50 KB** on busy pages. Fallback: `webp`, which the CLI supports, or a smaller phone height. Decided from the trial.
- **Dev server trouble** (port taken, missing env, slow start). The check says why and ends, the build is unaffected.
- **A picture shows real data.** Only kept pictures are committed, the user sees each one, and the public warning is shown.
- **The question at apply depends on the agent following the routing rule.** The script makes the decision testable, the eval cases check the rule text.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-18. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | Several modules change: close.mjs facts, the lanes.mjs routing block, the gitignore template and a new skill. All are additions. |
| Undo | low | Reverting the commits undoes it. Other projects get the rule and the gitignore line only on re-sync. |
| Safety | high | The check logs in with the test account from .env.local, and kept pictures can show real data and go public once pushed. |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, UI review (Impeccable critique + audit)
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, UI review (Impeccable critique + audit)
- **UI review because:** plugins/kit/scripts/visual.mjs (results page index.html)

<!-- kit-safeguards-data {"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"Several modules change: close.mjs facts, the lanes.mjs routing block, the gitignore template and a new skill. All are additions."},"undo":{"level":"low","why":"Reverting the commits undoes it. Other projects get the rule and the gitignore line only on re-sync."},"safety":{"level":"high","why":"The check logs in with the test account from .env.local, and kept pictures can show real data and go public once pushed."}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"uiWhy":"plugins/kit/scripts/visual.mjs (results page index.html)"} -->
