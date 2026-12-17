# Design

## Context

- `readPrd` (`scripts/knowledge.mjs`) returns `errors` (make a PRD invalid) and `warnings`. `listKnowledge` collects `warnings`, and `list` prints them, so a content hint added there would show up outside `prd-check`.
- `findSection`, `sectionGet` and `openQuestions` already parse sections. `section-get` on a missing heading returns `(section missing)`, so old PRDs are safe to read.
- `/kit:prd` already marks unsupported facts as "Assumption:" and has an open-questions step (step 7). "Before Ready" already runs `prd-check`.
- `agents/spec-reviewer.md` is the pattern for a reviewer: fresh context, Read, Grep and Glob only.
- Prompt and judged eval cases don't run yet (`tools/evals/lib.mjs`), so the reviewer's quality can't be covered by `npm run evals` today.

## Goals / Non-Goals

**Goals:**
- Facts come from the script, judgement from the skill and the agent.
- The PRD file format doesn't change.

**Non-Goals:**
- A score or grade for a PRD.
- Blocking Ready.
- Several reviewers, or a second one on another model.
- Reviewing proposals or specs (`/kit:ready` does that).

## Decisions

- **D1 `gaps` is its own list, next to `errors` and `warnings`.**
  - `readPrd` returns `gaps: [{ section, kind }]`, with `kind` one of `missing`, `empty`, `template`.
  - Only `prd-check` prints them, as `GAP <path>: <section> is empty`.
  - It stays empty for `Building`, `Shipped` and `Dropped`, so finished work never gets new advice.
  - Alternative: reuse `warnings`. Rejected: `list` prints those, which would turn advice into a nag.
- **D2 Template text is found by comparing with the template.**
  - A section is `template` when its text, with whitespace normalized, equals that section in `templates/prd.md` or `templates/prd-part.md`.
  - A section with only empty bullets, or only the bare `**In:**` and `**Out (and why):**` labels, counts as `empty`.
  - Alternative: look for known phrases. Rejected: it breaks as soon as the template's wording changes.
  - Limit: help text from an older template isn't recognized. That's a missed hint, never a false one.
- **D3 The evidence check is judgement, so it lives in the skill.**
  - Three lines, `ok` or `weak`, each with a reason. No numbers.
  - The user's own first-hand experience counts as evidence, because the kit is for people who often build for a problem they have.
  - No new marker: a parked item is an ordinary open question. No new frontmatter field either. "Doesn't ask again" holds within the session.
- **D4 One reviewer with seven angles, not seven reviewers.**
  - Evidence (read 2026-12-14): personas in the system prompt didn't improve accuracy on factual questions (arxiv.org/abs/2311.10054), and multi-agent debate often didn't beat simpler methods at a similar cost (arxiv.org/abs/2502.08788).
  - Neither study is about PRDs, so this is a judgement supported by related research, not proof.
  - One run also costs about a seventh of seven.
- **D5 The reviewer gets paths, not a summary.** A summary from the main chat would carry over its assumptions. For a part it also gets the parent's path.
- **D6 Output shape:** `<section> | <the hole> | <the question that closes it>`, at most five lines (seven until the user's decision D5 on 2026-12-16), then `checked: <angles>`. The cap makes it choose what matters.
- **D7 Kept findings become open questions.** Step 7, `/kit:next` and the Ready check already handle those, so no new file or state is needed.
- **D9 A PRD with parts is checked for Problem, Users and Goals only** (ready decision D1). Splitting moves Requirements and most of Scope into the parts, so the full list would raise false gaps on every split PRD. `readPrd` already knows a PRD's parts.
- **D10 A failed review is said out loud, with one retry** (ready decision D2). Usable means at least one finding in the D6 shape, or the "nothing worth raising" line. Anything else counts as failed, so silence is never read as approval.
- **D11 An earlier version is kept only before a big change** (ready decision D3).
  - The copy is saved by a script command (`knowledge.mjs prd-snapshot`), so the name, the folder and the findings block are the same every time.
  - It goes to `knowledge/archive/prds/`, because anything under `prds/` is listed as a live PRD and the kit never reads `archive/`.
  - It's taken just before the first change to a main section, so it holds the PRD with the kept findings already in Open questions. That shows what was asked and why the PRD changed.
  - Size is no concern: PRDs here are 5 to 10 KB.
  - Limit: dropped findings live only in the copy, which the kit never reads, so a later review may raise them again. Accepted, because dropping one again takes a second.
  - Alternative: rely on git history. Rejected: it isn't visible to someone reading the knowledge folder, and has no list of findings.
- **D8 Checked by hand with planted holes until judged evals run.**
  - Two made-up PRDs in `../temp`: one with five known holes, written down before the run, and one solid.
  - The bar, set before the runs: at least 4 of 5 holes found, at most 2 findings on the solid PRD, and no invented facts.
  - Changed by the user on 2026-12-16 (decision D4): on a carefully written PRD the reviewer gave 5 to 7 findings in three rounds, and every one was a real hole, so the count measured the test PRD more than the reviewer. The bar for the solid PRD is now that every finding is a real hole, checked by hand, within the cap. Round 3 met it (18 of 18 real).
  - Then the user lowered the cap from seven to five (decision D5): seven findings is too many to read and decide on. Round 4 reruns all six reviews with the cap of five, against the same bar for planted holes.
  - Results go in `evals/trials/`. The same pair becomes an eval case once the judge works.

## Risks / Trade-offs

- [The reviewer raises generic points] → Every finding must name a section and a question, with a cap of five. The solid PRD in D8 checks for over-flagging.
- [More steps before Ready] → One offer, skippable, and gaps are printed by a check that already runs there.
- [One trial of each PRD is thin evidence] → Run each three times and record all the runs.
- [Conflict with `kit-close`, which is being built in a worktree] → It also edits the README and CHANGELOG. Start this change after `kit-close` is merged and 2.1.0 is out.

## Migration Plan

None. No PRD file changes. To roll back, reinstall the earlier kit version.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-14. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | knowledge.mjs is imported by eight other kit scripts; the prd-check output only gains lines |
| Undo | low | Reverting the commits undoes it; no PRD file is changed by the update |
| Safety | low | No secrets, permissions, blocking hooks or network writes; the reviewer is read-only |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec

<!-- kit-safeguards-data {"date":"2026-12-14","ratings":{"reach":{"level":"medium","why":"knowledge.mjs is imported by eight other kit scripts; the prd-check output only gains lines"},"undo":{"level":"low","why":"Reverting the commits undoes it; no PRD file is changed by the update"},"safety":{"level":"low","why":"No secrets, permissions, blocking hooks or network writes; the reviewer is read-only"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]} -->
