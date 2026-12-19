# Proposal

PRD: knowledge/prds/design-system-for-consistent-ui.md @ 1bed552

## Why

While building Acme, the same thing keeps getting built again: the trial found four colour choosers, two title editors with the same rules and about ten own copies of arrow-key code. Nothing in the kit tells the agent what already exists before a UI change, and nothing catches a new copy after it. Impeccable can already write DESIGN.md and look components up in it, but its DESIGN.md never names a component's file, so its lookup can't answer "which file is the colour picker?". The trial showed that once entries name their file, Impeccable's `design-lookup` finds them (`evals/trials/design-system-trial.md`). This is M30.

## What Changes

- **New skill `/kit:design-system`, the first run per web-ui project:** writes DESIGN.md through `/impeccable document` (or merges into an existing one), lists the components with their files and variants, shows the near-copies in groups for the user to sort in one batch, tidies the file (asking before each move), and adds each planned merge to the project's loose ends. It never changes app code.
- **New script `design-system.mjs`** (zero dependencies): the component list and the near-copy shortlist from cheap code signals, the DESIGN.md checks (component entries, file references, the "Kept apart on purpose" list), the reuse section in a change's `design.md`, and a wrapper around Impeccable's `design-lookup`.
- **Reuse first in `/kit:ready`:** in a web-ui project, for a change that names UI files, ready shows the components and tokens that fit the change and any near-copy it would create. The user's answers go into the change's `design.md`, so apply follows them. With no usable DESIGN.md, ready offers the first run once.
- **Design check in `/kit:verify`,** inside the UI review step: new near-copies among the files the change added, stale file references in DESIGN.md, and hard-coded colours and spacing from `/impeccable audit` (it already runs there). The user sorts near-copies the same way. Advice only, never a block.
- **DESIGN.md rules,** inside Impeccable's format and Google's DESIGN.md spec: each Components entry starts with a one-line summary, names its file with a spec reference (`` `@src/components/ui/button.tsx` ``) and is at most 5 lines, and a last section, "Kept apart on purpose", holds what the user decided to keep separate.
- **Trial of jscpd** for pasted code, recorded in `toolkit.yaml` before it can feed the shortlist.

```
first run (once)                 every UI change
/kit:design-system               /kit:ready               apply          /kit:verify
  document / merge                 reuse-first list  -->  uses the  -->  design check
  component list (@refs)           (design-lookup)        components     (new copies,
  near-copies --> user sorts       answers -> design.md   it named       stale refs,
     same/variant --> loose ends                                          audit colours)
     different --> Kept apart                                             --> user sorts
```

## Capabilities

### New Capabilities
- `design-system`: the first run, the DESIGN.md rules, how near-copies are found and sorted, and where the answers go (Kept apart on purpose, loose ends).

### Modified Capabilities
- `build-readiness`: adds reuse first for UI changes in web-ui projects.
- `quality-gates`: adds the design check to the UI review at verify.

## Impact

- New: `plugins/kit/skills/design-system/SKILL.md`, `plugins/kit/scripts/design-system.mjs`, tests, eval cases.
- Changed: `plugins/kit/skills/ready/SKILL.md`, `plugins/kit/skills/verify/SKILL.md`, smoke test, README, CHANGELOG, plugin version 2.4.0.
- Tools: Impeccable, already adopted (its `document`, `design-lookup` and `audit`). Google's DESIGN.md linter is used only when the project has it installed: the script's own reference check covers stale files without it. jscpd is trialled, not adopted. `@shadcn/lint` was trialled and is not used (too noisy, trial notes).
- Unverified: that `design-lookup`'s output format stays as seen with Impeccable 4.13 (checked on the trial copy only).
