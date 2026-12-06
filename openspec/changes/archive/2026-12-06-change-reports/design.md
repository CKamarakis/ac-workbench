# Design

## Context

See proposal.md (Why). What exists today:
- `verify.md` and `decisions.md` each embed their state as JSON in an HTML comment (`kit-verify-data`, read by `verify.mjs readState`; `decisions.mjs readDecisions`). The facts a report needs are there already, machine-readable.
- `docs.mjs` builds the model (specs, archived changes, notes, cards, tools, undecided) and `docs-page.mjs` renders one offline HTML file. Its pages are `<section class="page" data-page="...">` switched by a small script, with a nav tree; there is no search and no tabs.
- The approved mock-up is `mockup/index.html` in this change: the reference for layout, sections, chips and links. Its report text was drafted from three real archived changes.

```
 change folder (active or archived)                  report.mjs facts --change <c> --json
 +------------------------------------+                    |
 | proposal.md   what / why           |---+                | (no tokens)
 | design.md     decisions, drift     |   |                v
 | decisions.md  JSON: user's calls   |   +--> facts --> AI prose --> draft in chat
 | verify.md     JSON: tests, reviews |   |                               |
 | specs/**      ADDED/MODIFIED/...   |   |                             keep
 | git log       commits              |---+                               v
 +------------------------------------+                         <change>/report.md
                                                                          |
              docs.mjs build (docs in use)  or  report.mjs build (no docs)
                                     |
                                     v
             one template (docs-page.mjs): [ Capabilities | Reports ]
```

## Goals / Non-Goals

**Goals:**
- One template and one render path for both tabs; the reports-only page is the same page with one tab.
- Facts are deterministic and tested; the AI's part is prose and the suggested categories only.
- `report.md` is plain Markdown a person can read and edit in any editor.

**Non-Goals:**
- Feature or project overviews (a later change, built on these tabs).
- Writing reports for all 37 archived changes now. The command works on any of them when asked.
- Search across the whole page at once (each tab searches its own content).

## Decisions

- **D1 Draft in the chat, file on keep.** The user reads before anything exists, and "move on" leaves no trace. *Alternative:* always write `report.md` and let the user delete it. Rejected: the user wants to check the work first, and a file nobody kept is noise in the archive.
- **D2 `report.md` is plain Markdown with fixed headings, no embedded JSON.** Front block (`change`, `date`, `mode`, `categories`) as YAML front matter, then `## What`, `## Why`, `## You should know`, `## Still open`, `## How it was checked`, `## Capabilities`, and in detailed mode `## Decisions`, `## Different from the plan`, `## Review findings`, `## Loose ends`. Decisions and findings are Markdown tables. *Alternative:* JSON in a comment, like `verify.md`. Rejected: the user may edit the report by hand, and a hand edit must survive; an unknown heading is shown as plain text (spec: Report file format).
- **D3 `report.mjs` reuses the existing readers.** `facts` calls `verify.mjs readState`, `decisions.mjs readDecisions`, the delta-spec parsing `verify.mjs deltaScenarios` already does (extended to count requirements per `## ADDED/MODIFIED/REMOVED/RENAMED` header), and `git log` on the change folder. It finds an archived change by name with or without the date. *Alternative:* the AI reads the files and counts. Rejected: costs tokens and counts drift between runs.
- **D4 Categories: counted vs confirmed, shown differently.** Counted ones (Added, Changed, Removed, Renamed) come from the facts; the fixed list Feature, Fix, Migration, Breaking, Tool update, Security, Docs is suggested by the AI and confirmed by the user before keep. On the page counted chips are solid, confirmed ones outlined (as in the mock-up). *Alternative:* free-form tags. Rejected: filters stop working once names drift ("bugfix", "fix", "bug").
- **D5 One template, tabs added to `docs-page.mjs`.** `renderPage` gains a tab bar and a Reports page built from a list of parsed reports; `docs.mjs buildModel` adds `reports` (every `report.md` under `openspec/changes/` and `openspec/changes/archive/`). Without `knowledge/docs/`, `report.mjs build` calls the same renderer with only the reports and writes `knowledge/reports/index.html`. *Alternative:* a separate reports template. Rejected: the user asked for the same template and functions, and two templates drift.
- **D6 Search runs in the page over text the build writes into each item** (a lower-cased `data-text`, as in the mock-up). No index file, no library, no network. *Alternative:* a search library such as Lunr. Rejected: the kit's scripts are zero-dependency (foundation card `zero-dependency-scripts`), and a substring match is enough for tens of reports.
- **D7 Links by anchor.** Reports are `#report/<folder>` (the change folder, dated once archived), capabilities keep `#spec/<path>`. (Changed at verify 2026-12-04: the bare change name collides when an active and an archived change share it.) The existing `show()` switches to the right tab from the anchor, so links work in both directions and from outside the page. A history entry gets a report link only when that change has a `report.md`.
- **D8 Capability intro lives in the capability note.** `title:` front field plus `## In short`, `## You use it when`, `## Key points` in `knowledge/docs/<path>.md`; `parseNote` reads them; the scan lists notes without a title or In short; `/kit:docs` drafts them with its existing per-draft or one-yes batch flow. The plain title shows in the tree with the spec name under it. *Alternative:* take the intro from the spec's Purpose. Rejected: Purpose is written for the spec, and several are thin (`repo-privacy` still has the TBD placeholder).
- **D9 The skill never chains into the archive.** `/kit:report` ends after keep (or after the draft when the user moves on). "Report then archive" works through `/kit:next` step chaining, which runs each step with its own rules.
- **D10 Reports only for verified work** (user, 2026-11-29, ready D3). An active change needs a passing or overridden `verify.md`; otherwise the skill names `/kit:verify` and drafts nothing. Archived changes always get one. *Alternative:* allow a mid-build report that says "not verified yet". Rejected by the user: a report describes finished work.
- **D11 Work changes are handed off** (ready D1). When the user says the work is wrong, `/kit:report` names `/openspec-update-change` or `/openspec-apply-change` and redrafts after; it never edits code or plan, like `/kit:verify`.
- **D12 One page per project** (ready D4). When `knowledge/docs/` exists, the docs build removes `knowledge/reports/index.html` and says so; the reports now live in the Reports tab.
- **D13 "Docs page build" split** (ready D2). Its "search is deferred" line is false once this change ships, so it is copied under MODIFIED without that line, its description cut to the page itself, and each bullet moved to its own ADDED requirement with a new scenario. Meaning unchanged; `--strict` passes.

- **D14 `keep` checks what the page relies on** (verify, 2026-12-04). It refuses a draft whose counted categories differ from the facts, that misses a section of its mode or has them out of order, or that would keep an unverified active change, and it never writes through a link. *Alternative:* rely on the skill's instructions. Rejected: the reviews showed a draft could get through with wrong chips and filters.
- **D15 Commits of one change only** (verify). The facts list commits from the change's `created:` date up to the commit that archived it, on both folder paths. *Alternative:* every commit on the folder name. Rejected: a later change with the same name mixed its commits in.
- **D16 Page fixes from the UI review** (verify, the user: "fix everything"). A search match opens Detailed. Search and filter live in the address, and `/` jumps to the search. Following a link moves the focus and, on a phone, scrolls past the capability list. Result counts are announced, the page has an h1, confirmed chips are dashed, and reports show capabilities by their plain titles.
- **D17 Critique snapshots stay local.** `.impeccable/critique/` is gitignored: Impeccable writes the target's full local path into each snapshot, and the repo is public.

## Risks / Trade-offs

- [The AI's "you should know" misses what matters] → the draft is read before keep (D1), and the facts list every drift and finding the change recorded, so the prose works from the record, not from memory.
- [Older archived changes have thin sources] → the report says which sources were missing (spec: Reports on archived changes); nothing is filled in by guess.
- [Existing docs pages change for every project on a kit update (tabs, search)] → the Capabilities tab keeps today's content and anchors; a project with no reports sees an empty Reports tab that names `/kit:report`.
- [Page size grows with many reports] → reports are short Markdown; at tens of reports this is small next to today's 400 KB docs page (spec text dominates).
- [First run of `/kit:docs` after the update drafts an intro for every capability (20 in this repo)] → the existing one-yes batch covers it; the user can say "Not now".

## Migration Plan

- Minor kit release (2.1.0): no removed behavior. CHANGELOG and README name `/kit:report` and the new tabs.
- `npm run smoke` gains a step that keeps a report in a throwaway project and builds both page variants.
- Rollback: revert the commits; kept `report.md` files stay readable as Markdown.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-11-29. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | high | new report.md format and /kit:report skill name; routing block gains a report lane and every project's docs page gets tabs and search via docs-page.mjs (imported by docs.mjs and 2 tests) |
| Undo | low | reverting the commits undoes it; report.md is written only on keep |
| Safety | low | no secrets, permissions or network writes; the archive gate is only checked, not changed |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, UI review (Impeccable critique + audit)
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, edge-case probes, medium security findings block, your OK before merge, UI review (Impeccable critique + audit)
- **UI review because:** plugins/kit/scripts/docs-page.mjs (docs page and reports page)

<!-- kit-safeguards-data {"date":"2026-11-29","ratings":{"reach":{"level":"high","why":"new report.md format and /kit:report skill name; routing block gains a report lane and every project's docs page gets tabs and search via docs-page.mjs (imported by docs.mjs and 2 tests)"},"undo":{"level":"low","why":"reverting the commits undoes it; report.md is written only on keep"},"safety":{"level":"low","why":"no secrets, permissions or network writes; the archive gate is only checked, not changed"}},"recommended":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"chosen":["scenario-check","worktree","spec-review","probes","security-weighted","user-ok","ui-review"],"uiWhy":"plugins/kit/scripts/docs-page.mjs (docs page and reports page)"} -->
