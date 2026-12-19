## MODIFIED Requirements

### Requirement: Smoke-test judge
`npm run smoke:check` SHALL list the kit files whose content differs from what the last passing smoke run saw as it started, committed or not, added or removed files included. It SHALL say "smoke test recommended" with the count, or "not needed". Kit files are the plugin's scripts, hooks, skills, templates, data and `plugin.json`, the marketplace manifest and `toolkit.yaml`. With no recorded pass it SHALL recommend a run. It SHALL exit 0 when no run is needed and non-zero when one is recommended. It SHALL use no AI.

#### Scenario: Script changed since last pass
- **GIVEN** the last pass was at commit `abc1234` and `plugins/kit/scripts/verify.mjs` changed since
- **WHEN** the user runs `npm run smoke:check`
- **THEN** it prints "smoke test recommended: 1 kit file changed" and lists the file

#### Scenario: Only docs changed
- **GIVEN** only `docs/roadmap.md` and a note changed since the last pass
- **WHEN** the user runs `npm run smoke:check`
- **THEN** it prints "smoke test not needed" and exits 0

#### Scenario: Never passed
- **GIVEN** no smoke pass is recorded
- **WHEN** the user runs `npm run smoke:check`
- **THEN** it recommends a run because none is recorded

#### Scenario: Passed on uncommitted files
- **GIVEN** `plugins/kit/scripts/verify.mjs` was edited and not committed, and `npm run smoke` then passed
- **WHEN** the user runs `npm run smoke:check`, before or after committing the file
- **THEN** it prints "smoke test not needed" and exits 0

#### Scenario: Pass recorded by an older kit
- **GIVEN** the recorded pass has a commit but no file contents, and `plugins/kit/scripts/verify.mjs` changed since that commit
- **WHEN** the user runs `npm run smoke:check`
- **THEN** it lists `plugins/kit/scripts/verify.mjs`, as before
- **AND** a recorded commit git no longer knows makes it recommend a run and say why
