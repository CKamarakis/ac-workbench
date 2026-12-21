---
title: Design system for consistent UI
status: Building
sources:
  - notes/2026-12-18-design-system-for-consistent-ui-across-projects.md
change: design-system
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

While building Acme, the same thing keeps getting built again instead of reused. The user noticed three color pickers. The trial found four, plus two title editors with the same rules and about ten separate copies of the arrow-key code. Styles get recreated for no reason. The user can't tell what already exists, so every new screen means guessing, and they feel unsure about their own work (`notes/2026-12-18-design-system-for-consistent-ui-across-projects.md`, `evals/trials/design-system-trial.md`). Impeccable can already describe a design and merge copies, but the kit never offers it, and nothing stops a new copy while building.

**The bet:** if the kit lists what already exists before a UI change, and checks for new copies after it, fewer copies get built and new screens look consistent with less guessing.

## Users

People building a web app with the kit, starting with the kit's owner. They aren't designers. They want each screen to look and work like the rest without having to remember what's already there.

## Goals and success measures

- **Goal:** one component per job. A new screen reuses what exists, and a near-copy is caught and sorted by the user.
- **Measure:** after the first run on Acme, the next two UI changes add no near-copy of something the reuse-first list showed. Yes or no.
- **Measure:** the first run on Acme gets every near-copy group sorted in one batch of questions. Yes or no.
- **Must not get worse:**
  - Changes without screens: no question, no list, no extra tokens.
  - DESIGN.md size: the tidied file has no more prose words than before (the trial went from 2,694 to 2,637).
  - Cost: the next run measures tokens for the first run and for one ready-plus-verify pair, and the user sets a limit from those numbers.

## Scope

**In:**
- `/kit:design-system`, first run per project: create DESIGN.md or merge into it, list the components with their files and variants, the user sorts the near-copies, tidy the file, and add the merges to loose ends.
- Reuse-first in `/kit:ready` for UI changes, through Impeccable's `design-lookup`. The answers go into design.md.
- A check in `/kit:verify` for new near-copies, new hard-coded colors or spacing (through `/impeccable audit`) and stale file references.
- Structure rules for DESIGN.md, kept inside Impeccable's format and Google's DESIGN.md spec.
- A trial of jscpd for pasted code, before it becomes a default (`toolkit.yaml`).
- Assumption: `web-ui` projects only, the ones that have Impeccable.

**Out (and why):**
- Merging code during the first run. Each merge is its own small change, with tests and a visual check (user, 2026-12-18).
- A style shared across projects. That's M31. shadcn registries, which install your own components into a new project, are noted there.
- Storybook's MCP server. Storybook itself is now in, as the component page part (user, 2026-12-21, `explore/design-system-page.md`). Claude writes the stories with Storybook's own skills.
- Paid usage trackers such as Omlet. Not needed at this size.
- Impeccable's own flow (shape, new-work, finish review). The kit calls single commands at its own steps (`impeccable-in-flow` explore).
- A component lookup of our own. Impeccable's `design-lookup` already returns entries once they name a file (trial).

## Requirements

**First run**
- Given a web-ui project with no DESIGN.md, when I run `/kit:design-system`, then it runs `/impeccable document` and goes on to the component list.
- Given a project with a DESIGN.md, when I run it, then Impeccable's own question (refresh, overwrite or merge) comes first, with merge recommended.
- Given the code, when the component list is built, then each reusable component has an entry in DESIGN.md's Components section: a one-line summary first (what it's for and when to use it), its file as a DESIGN.md reference (`@src/components/ui/button.tsx`), and its variants, in 5 lines at most.
- Given the code, when near-copies are looked for, then a shortlist comes from cheap signals (same prop names, same imports, the same keyboard code, and pasted code if jscpd passes its trial), and Claude judges the shortlist before I see it.
- Given near-copies found, when the list is done, then I see them grouped, with a recommendation per group, and I answer all the groups in one batch: same thing, variant, or different.
- Given I answer "same thing" or "variant", when the run ends, then each merge is added to the project's loose ends and no app code has changed.
- Given I answer "different", when the run ends, then one line with the reason is added under "Kept apart on purpose", and later runs don't ask about it again.
- Given product behavior in DESIGN.md (timers, stages, wording), when the tidy step runs, then it's moved out only if a spec already holds it, after asking me. Otherwise it stays.
- Given a value the prose names that isn't a token, when the tidy step runs, then it's offered as a new token. A family of many shades can point to its source file instead.

**Reuse first (`/kit:ready`)**
- Given a change whose design or tasks name UI files, when I run `/kit:ready`, then I see the components and tokens that fit the change, from `design-lookup`, and any near-copy the change would create.
- Given my answers, when ready finishes, then design.md records which components the change reuses, so apply follows them.
- Given a change with no UI, when I run `/kit:ready`, then nothing about the design system is shown.

**Check (`/kit:verify`)**
- Given a UI change, when I run `/kit:verify`, then it lists new components that look like existing ones (the same shortlist method as the first run), and new hard-coded colors or spacing from `/impeccable audit`.
- Given a near-copy found, when verify asks, then I sort it the same way as in the first run.
- Given a near-copy outside the change, when verify asks, then I choose fix now or loose end, with loose end as the default.
- Given a component entry whose file no longer exists, when verify runs, then it says which entry is stale. It uses the `broken-ref` rule of Google's DESIGN.md linter and ignores its token warnings (`orphaned-tokens`, `missing-primary`). Without the linter, Claude checks the files itself.
- Findings are advice and never block the archive.

**DESIGN.md rules**
- Impeccable's format stays as it is: frontmatter tokens and its sections, plus one last section, "Kept apart on purpose". Google's spec keeps unknown sections and doesn't treat them as errors.
- Files are named with the spec's `@path` references, so Google's linter warns when a file is gone.
- Each Components entry starts with a one-line summary and is 5 lines at most. There's no limit on the whole file.
- History goes in decision records, not DESIGN.md.

## UX notes and assets

- Flow: first run, then reuse-first at each UI change's ready, then the check at verify.
- The sort question shows each group as a short table (component, what it does, where it's used), a recommendation, and the three answers.
- Example from the trial: the four color choosers became "variants on the swatch grid, with the big picker kept apart but drawing its swatches with the grid".

## Risks

| Risk | How we'd notice | What we'd do |
|---|---|---|
| The shortlist misses copies with different names and code | Verify or the user finds a copy the first run missed | Add a signal, or try a structure-matching tool such as MergeUI after a trial |
| DESIGN.md becomes a pile anyway | Entries over 5 lines, or prose words going up after a run | Tighten the entry rule, and move more to specs |
| Impeccable changes `design-lookup` or the format | The tool review's release notes, or a lookup returning nothing | Fall back to reading DESIGN.md directly |
| Google's spec moves on (it's alpha, and now has 10 sections where Impeccable writes 8) | The tool review | Follow Impeccable's format, and note the difference |
| Token cost too high | The trial numbers | Scope the run to one area of the app |
| Google's linter and Impeccable disagree (Impeccable names colors by what they are, the linter wants a `primary` key) | Its `missing-primary` warning | Ignore that rule and `orphaned-tokens`, and use only `broken-ref` and errors (trial, 2026-12-19) |

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|
| design-system-for-consistent-ui/component-page | Component page |

## Open questions

- None. The two last ones were answered by the trials on 2026-12-19 (`evals/trials/design-system-trial.md`): Google's linter accepts the file and its `broken-ref` rule is used in verify, and `@shadcn/lint` is not a default because it's too noisy for an app that styles its components on purpose.
