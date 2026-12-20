# Tasks

## 1. Wider trigger

- [ ] 1.1 Add the payment, browser-security, admin, CI and deploy words to `SECURITY_PATHS`, and the new kinds to the "not needed" reason (D1). Verify with tests in `tests/kit/verify.test.mjs`: each new word and file needs the review, `useTokens.ts` and `Card.tsx` still don't
- [ ] 1.2 `newPackages(dir, change, changed)`: new names in `dependencies` and `devDependencies` against the base commit (D2). Verify with tests: a new dependency needs the review and is named, a version bump and a new script don't, a new `package.json` counts all its dependencies, unreadable JSON means needed
- [ ] 1.3 `riskyCode(dir, change, changed)`: risky patterns in added lines of code files and new files (D3). Verify with tests: `innerHTML` added to `Card.tsx` needs the review and names the file, the same line removed doesn't, a test file and a Markdown file don't, `regex.exec(` doesn't
- [ ] 1.4 `securityNeed` takes `{ newPackages, riskyCode }`, and `run` passes both in its two places (D4, D5). Verify with a `runVerify` test on a git project: a new package and an `eval(` line show in `securityNeed.why`

## 2. Skill and release

- [ ] 2.1 Update the verify skill's security step to list the new kinds. Verify the evals in `evals/verify/cases.yaml` still pass
- [ ] 2.2 Kit 2.5.2: bump `plugin.json`, add the CHANGELOG entry. Verify `npm test`, `npm run evals` and `npm run smoke` pass
