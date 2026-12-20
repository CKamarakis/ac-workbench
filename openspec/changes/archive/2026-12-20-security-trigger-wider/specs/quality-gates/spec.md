## MODIFIED Requirements

### Requirement: Security review only for risky changes
Verify SHALL work out whether the security review is needed, from the change's files, the lines it adds and the Safeguards. When nothing risky is found, the run SHALL record the security review as `not needed`, with the reason. The user SHALL still be able to ask for it.

#### Scenario: Copy and layout change
- **GIVEN** a change edits only a component's text and styles, and has no Safeguards rating safety high
- **WHEN** verify runs
- **THEN** the security review is recorded as `not needed: no risky files, no new packages, no risky code`, and no advisory item asks for it

#### Scenario: Upload route changed
- **GIVEN** a change edits `app/api/upload/route.ts`
- **WHEN** verify runs
- **THEN** the security review is needed, and the report lists it as not recorded until it runs

#### Scenario: User asks anyway
- **GIVEN** the security review was recorded as `not needed`
- **WHEN** the user asks for it and it runs
- **THEN** the report records it as `ran`, with its findings

#### Scenario: Risky file names
- **WHEN** a change touches a file whose name or folder says login or sessions, permissions, stored data, uploads, an API route, middleware, env files, payments (`payment`, `billing`, `stripe`, `checkout`, `webhook`), browser security (`cookie`, `cors`, `csrf`, `jwt`, `crypto`, `security`) or admin pages
- **THEN** the security review is needed, and the reason names the files

#### Scenario: CI and deploy files
- **WHEN** a change touches a file in `.github/workflows/`, a `Dockerfile` or a `docker-compose` file
- **THEN** the security review is needed, and the reason names the files

#### Scenario: New package
- **GIVEN** a change adds a dependency to a `package.json`, in `dependencies`, `devDependencies`, `optionalDependencies` or `peerDependencies`
- **WHEN** verify runs
- **THEN** the security review is needed, and the reason names the new package
- **AND** a changed version of a package that was already there, or a new script, does not count

#### Scenario: Risky code in an ordinary file
- **GIVEN** a change adds a line with `child_process`, `execSync(`, `spawnSync(`, `eval(`, `new Function(`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML` or `document.write(` to a code file
- **WHEN** verify runs
- **THEN** the security review is needed, and the reason names the pattern and the file
- **AND** lines in test files, Markdown and the plan folders don't count, and neither do removed lines
- **AND** when git can't give the added lines, or a new file is too big to read, the reason says so and the review is needed

#### Scenario: Safety rated high
- **GIVEN** the Safeguards rate safety high
- **WHEN** verify runs
- **THEN** the security review is needed, whatever the files
