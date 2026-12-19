---
title: Design system for consistent UI
sources:
  - notes/2026-12-18-design-system-for-consistent-ui-across-projects.md
prd: prds/design-system-for-consistent-ui.md
---

# Design system for consistent UI

Written by the kit (`explore.mjs`) at the end of `/openspec-explore`; saves only add.

## Decisions

- Split in two tracks. A: consistent UI inside one project, first. B: your own style across projects (a starter for the next small project), a separate explore later that borrows what A learns. B can start sooner from a plain DESIGN.md if a new project comes first
- Use what Impeccable already has: /impeccable document writes DESIGN.md from the code, /impeccable extract finds repeated components and hard-coded values and merges them (3+ uses rule). The kit never offers them today. The gap is that nothing stops new copies
- A new kit skill, /kit:design-system: a first run per project, then checks during each UI change. The kit calls single Impeccable commands at its own stages, not Impeccable's whole flow (same as the impeccable-in-flow explore)
- First run: DESIGN.md is created with /impeccable document, or merged into when it exists (document asks refresh, overwrite or merge). Then a list of components with their file and variants, then the user sorts the near-copies in one batch, then the file is tidied (asking before each move). The output is a clean DESIGN.md and a list of merges
- Merges come later: each 'same thing, merge them' answer becomes its own small change with tests and a visual check. The first run doesn't change app code
- /kit:ready shows a reuse-first list (components and tokens that fit the change, near-copies found) and the answers go into design.md so apply follows them
- /kit:verify checks again for new copies and new hard-coded colors or spacing made during the build. The user sorts what it finds. A copy outside the change: ask fix now or loose end, defaulting to a loose end
- Near-copies are never decided by the kit. The user picks: same thing (merge, with a recommendation of which to keep and why), variant (one component with an option), or different (keep both, never ask again)
- 'Keep both' answers live in DESIGN.md, in a new last section 'Kept apart on purpose', one line each with the reason. Impeccable keeps unknown sections (reference/document.md line 62)
- DESIGN.md keeps Impeccable's structure (Google's DESIGN.md format: frontmatter tokens and eight sections), plus two rules: each Components entry names its file and variants in 3-5 lines, and the 'Kept apart on purpose' section. How a thing looks and responds stays in DESIGN.md; what it does (timers, stages, copy flow) goes in the spec; history goes in decision records; every value the prose names is a token in the frontmatter
- Found in Acme's DESIGN.md (277 lines, 16 commits): good tokens and named rules, and a 'user decided, don't ask again' entry already. But product behavior crept in (one entry is about 150 words of timers and stages), history crept in, tokens drifted (named in prose, missing from the frontmatter), and there is no component list: no color picker entry although the app had three
- Trial on a copy of Acme in ../temp, starting with the color pickers: document in merge mode, then extract, then check the structure rules shrink the file without losing decisions. Record copies found, whether the merge keeps the look and behavior, and the tokens used. Kit findings in evals/trials/, Acme details in private/
- Skill name: /kit:design-system (user, 2026-12-18)

## Open questions

- Q1 Does Google's DESIGN.md linter accept the extra 'Kept apart on purpose' section? (unverified; Impeccable's docs only say the format keeps unknown sections)
- Q2 Size warning for DESIGN.md: about 300 lines is a guess, tuned in the trial
- Q3 Does /impeccable audit already flag hard-coded colors and spacing that should be tokens? (unverified)
- Q4 Which outside tools help (Storybook, shadcn-style registries, token linters)? Not researched yet
