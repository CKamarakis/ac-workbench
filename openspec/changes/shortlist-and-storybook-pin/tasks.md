## 1. Shortlist

- [x] 1.1 Tests for the two new scenarios (popup props alone, popup props with other shared props), failing first
- [x] 1.2 Add the popup props to `COMMON_PROPS`, and run the shortlist on a copy of Acme (15 groups before, 12 after, all 3 dropped were false)

## 2. Storybook install

- [x] 2.1 Tests for `storybookInstall`: the tested version, the package manager from each lockfile, the fallback to `@latest` with its note
- [x] 2.2 `storybookInstall` and the `storybook-install` command in `design-system.mjs`
- [x] 2.3 SKILL.md step 9 runs `storybook-install`, and its failure branch handles a Windows block. `toolkit.yaml` install note, `npm run registry`
- [x] 2.4 Evals: a script case for `storybook-install`, a judgment case for the Windows block

## 3. Release

- [ ] 3.1 Kit 2.6.2 (plugin.json, CHANGELOG), `npm test`, `npm run evals`, `npm run smoke`
