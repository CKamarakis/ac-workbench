# Tasks

## 1. Script facts

- [x] 1.1 `design-system.mjs stories`: DESIGN.md entries vs `*.stories.tsx` files that call `designSection('<name>')`, reporting missing, unknown and gone, and whether the page is present (D3). Verify with tests in `tests/kit/design-system.test.mjs` for spec design-system "Stories matched with DESIGN.md" (Gaps listed) and the second-run cases (New entry, Entry removed)
- [x] 1.2 `design-system.mjs registered --files`: per exported component in the files, registered, local (`## Local on purpose`) or new, plus `register` answers from the Reuse section that still have no entry (D6). Verify with tests for quality-gates "Components registered at verify" (Unplanned new component, Kept local, Confirmed at ready but not registered)
- [x] 1.3 `design-system.mjs reuse` accepts `register` and `local` answer words, and `check` reads `## Local on purpose` as a known section (D6). Verify with tests for build-readiness "New components named at ready" (New component confirmed, One-off screen part)

## 2. Storybook templates

- [x] 2.1 `plugins/kit/templates/storybook/`: `design-md.ts` (missing section returns a note, never throws), `raw.d.ts`, `font-check.stories.tsx` (D2, D4). Verify with a test that runs `designSection` on a sample DESIGN.md: found, edited and renamed headings (spec: Description shown, DESIGN.md edited, Heading renamed)

## 3. Skills

- [x] 3.1 `/kit:design-system`: the component page step after the component list. Offer on web-ui with Next.js, install on a yes (D1), copy the templates, hand Storybook's setup plan to one agent with the kit's rules (variants, disabled and loading, sample data, can't-show list, titles from DESIGN.md, themes, viewports, accessibility as warnings, the font check), ask to commit uncommitted changes first, list changed files, stop with the error, the changed files and the undo steps when a step fails, then build (D1, D7). Second run: stories for `missing` only, `gone` listed for the user. Verify with evals in `evals/design-system/cases.yaml`: offered and declined, nothing installed without a yes, second run writes only missing
- [x] 3.2 `/kit:ready` reuse first: name planned new components that look reusable, ask register or local in the same batch, write them with `reuse` (D6). Verify with an eval in `evals/ready/cases.yaml`
- [x] 3.3 `/kit:verify` design check: run `registered` on the added and changed UI files, ask register or keep local in one batch, write the DESIGN.md entry (and the story when the page is present) or the local line, report changed registered components against their entry and story, report `stories` gaps, and run the story tests when the page exists and UI files changed, all advisory (D6, D9). Verify with an eval in `evals/verify/cases.yaml`

- [ ] 3.4 Routing block: the registration-while-building line in `lanes.mjs` (D10). Verify with a test in `tests/kit/lanes.test.mjs` for skill-routing "Registration while building" (Rule in the routing block)

## 4. Release and trial

- [ ] 4.1 Kit 2.6.0: `plugin.json`, CHANGELOG entry, README row for the component page. Verify `npm test`, `npm run evals` and `npm run smoke` pass
- [ ] 4.2 Trial on a fresh copy of Acme in `../temp`: one `/kit:design-system` run gives a page with every DESIGN.md component that can show, story tests and the static build pass, existing tests pass, the built site opens at 390 px, a change that adds a component gets registered at verify, tokens recorded. Record the verdict in `toolkit.yaml` and `evals/trials/storybook-trial.md`
