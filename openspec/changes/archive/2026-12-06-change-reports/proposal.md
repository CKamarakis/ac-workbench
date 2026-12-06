# Proposal

## Why

Before archiving, the user wants to read what was built, why, and the one or two things they should know, so they can push back before the change is closed. Today that lives across `proposal.md`, `design.md`, `decisions.md`, `verify.md` and the git log, and nothing turns it into a short read. The docs page shows capabilities, but a first-time reader can't tell what each one is for (note `knowledge/notes/2026-11-26-change-report-before-archive-short-and-detailed-modes.md`; explore 2026-11-28/29, mock-up approved by the user).

## What Changes

- **New `/kit:report [short|detailed] [<change>]`.** It drafts a report of one change **in the chat first**. The user reads it and either asks for changes (to the work or the report), says **keep** (writes `report.md` in the change folder), or moves on. A report is never required: "just archive" works as today, and the archive gate doesn't look for one.
- **Two modes.**
  - Short (about 10 lines): what, why, "you should know" (1-2 points, including anything that differs from what the user asked or would expect), still open, how it was checked, capabilities touched.
  - Detailed adds: decisions (picked / instead of / downside), what differed from the plan, review findings and their outcome, loose ends.
- **Works on archived changes too.** The same command on an archived change reads the same files. Older changes without `decisions.md` give a thinner report that says which sources were missing.
- **Facts by script, prose by the AI.** A new `report.mjs` collects the facts at no token cost: capabilities touched, requirement counts from the delta spec headers, verify result, reviews and findings, decisions, commits. The AI writes only the prose.
- **Categories.** Added / Changed / Removed / Renamed are counted by the script from the delta specs (after Keep a Changelog, <https://keepachangelog.com/en/1.0.0/>). Feature, Fix, Migration, Breaking, Tool update, Security and Docs are named by the AI in the draft, and the user confirms them.
- **One page, two tabs, linked both ways.** The kit's page template gains a **Reports** tab (newest first, short/detailed per report, search, category filters) next to **Capabilities** (today's docs page). A report links to each capability it touched; a capability's history links to its reports. One fixed template, filled by a script: no page is written by the AI.
- **Capability pages a first-time reader understands.** A capability note may carry a plain title, a short "In short", "You use it when" and "Key points". `/kit:docs` drafts them on a yes; the page shows them above the requirements.

```
 /kit:report [short|detailed] [change]
        |
   report.mjs facts  (no tokens)
        |
        v
   draft in the chat --- "change X" ---> fix work or report, redraft
        |
        +--- "keep" ---> openspec/changes/<change>/report.md
        |                      |
        |                      +--> page: Reports tab  <--links-->  Capabilities tab
        |
        +--- move on / "just archive" ---> nothing written
```

Not in this change: overviews of a whole feature or project (later, built on the two tabs), any report written without the user asking, and the stale archive-gate note in `knowledge/docs/quality-gates.md` (a docs refresh).

## Capabilities

### New Capabilities
- `change-reports`: drafting, keeping and viewing a what/why/how report of one change, active or archived, in a short or detailed mode, with categories.

### Modified Capabilities
- `living-docs`: capability notes gain optional first-time-reader sections (and the scan lists notes without them); the page gains the Reports tab, a search on each tab, and history links to reports. "Docs page build" drops its "search is deferred" line and is split into one requirement per behavior, with no change in meaning (ready D2).
- `kit-self-test`: "End-to-end smoke test without AI" names the test area (`../temp` when it exists) instead of the system temp folder, as the smoke test has worked since kit-followups D6 (found at verify, 2026-12-04).

## Impact

- New: `plugins/kit/skills/report/SKILL.md`, `plugins/kit/scripts/report.mjs`, tests in `tests/kit/`, eval cases in `evals/report/`.
- Changed: `plugins/kit/scripts/docs.mjs`, `plugins/kit/scripts/docs-page.mjs` (tabs, reports, search, capability intro), `plugins/kit/skills/docs/SKILL.md`, `tools/smoke.mjs`.
- Release: a minor kit version (2.1.0), CHANGELOG and README.
- Reference design: the approved mock-up, copied into `openspec/changes/change-reports/mockup/index.html`.
