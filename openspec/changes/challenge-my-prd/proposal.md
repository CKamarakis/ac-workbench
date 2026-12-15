# Proposal

Milestone: M22

## Why

A solo builder has nobody to push back on a PRD. Today `prd-check` looks at the file's structure (status, title, sources) and never at its content, so a PRD with an empty Users section or a problem nobody has shown to exist can be marked Ready. The kit reviews code against the spec after the build (`spec-reviewer`), but nothing reviews the PRD before it, when a wrong idea is still cheap to change.

The user picked this as the first of three must-haves on 2026-12-14, after a review of another PM toolkit. Only ideas were taken from it, in our own words.

## What Changes

- **`prd-check` points out gaps.** It names the main sections that are missing, empty or still hold the template's help text. Gaps are advice: the PRD stays valid and the exit code stays the same.
- **Evidence check while drafting.** After a draft, `/kit:prd` says in one line each how well the PRD supports its problem, its users and its evidence. For a weak one, the user can answer now, keep it as an open question, or go on.
- **One fresh review, on a yes.** Before a PRD becomes Ready, or whenever the user asks, `/kit:prd` offers a review by a new read-only agent, `prd-reviewer`. It has not seen the conversation. It looks for holes from seven angles: value, users, scope, feasibility, missing cases, safety and privacy, and the case for not building it.
- **The user picks what to keep.** Findings they keep go into Open questions, and the existing questions step handles them. The rest are dropped.

```
 notes ──► draft ──► evidence check ──► open questions ──► "Ready?"
                     problem  ok                             │
                     users    weak ─► answer / park / go on  ▼
                     evidence ok                   prd-check: gaps (advice)
                                                             │
                                              offer: fresh review? ── no ──► Ready
                                                             │ yes
                                                             ▼
                                            prd-reviewer (read-only, 7 angles)
                                                             │ up to 7 findings
                                                             ▼
                                         you pick ──► Open questions ──► Ready
```

Nothing here blocks: every step can be skipped, and the status still changes only on the user's yes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `prd-authoring`: adds gaps in `prd-check`, the evidence check, and the fresh review with its findings flow.

## Impact

- New: `plugins/kit/agents/prd-reviewer.md`.
- Changed: `plugins/kit/scripts/knowledge.mjs` (`prd-check` gaps), `plugins/kit/skills/prd/SKILL.md`, tests, `evals/prd/cases.yaml`, README, CHANGELOG, plugin version.
- Existing PRDs: no file changes and no new errors. `prd-check` may print advice for PRDs not yet being built. `list`, `/kit:next` and `/kit:status` print what they print today.
- Tokens: the review is one extra agent run, only after a yes.
- Ships after 2.1.0.

## Not in this change

Separate changes, agreed on 2026-12-14: examples of good and bad answers for AI features, research with source, date and confidence, running the judged evals, and the "did it work?" check after release.
