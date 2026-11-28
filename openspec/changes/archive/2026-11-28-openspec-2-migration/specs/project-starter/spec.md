## ADDED Requirements

### Requirement: Setup summary closing lines
After the next step, the starter's summary SHALL add one line saying that the `/openspec-*` skills come from OpenSpec, as a short link rather than the full URL, and that `/kit:next` guides the user through explore, propose, apply and archive, and then close with "**Have fun!**".

#### Scenario: Closing lines after any next step
- **WHEN** the setup summary has named its next step
- **THEN** the next line names OpenSpec as a short link and `/kit:next` as the guide, and the last line is "**Have fun!**"

### Requirement: OpenSpec skills stay in the project
When the starter sets up OpenSpec, it SHALL install OpenSpec's skills for this project only, and SHALL make sure `openspec/config.yaml` records that the skills live in the project (`skillsScope: project`). It SHALL NOT run an OpenSpec command that installs skills for every project on the machine. A config that already records project scope SHALL be left as it is; one that records global scope SHALL be reported as a conflict, not changed.

#### Scenario: New project
- **WHEN** the starter sets up OpenSpec in an empty folder
- **THEN** the OpenSpec skills are in the project's own folders, nothing is added to the user's home skills folders, and `openspec/config.yaml` has `skillsScope: project`

#### Scenario: Existing project without the key
- **GIVEN** a project with `openspec/config.yaml` and no `skillsScope`
- **WHEN** the starter plans a re-sync
- **THEN** the plan shows adding `skillsScope: project` as a `CHANGE`, applied on the same yes as other changes

#### Scenario: OpenSpec folder without a config
- **GIVEN** a project with `openspec/` and no `openspec/config.yaml` (or `config.yml`)
- **WHEN** the starter plans and the user says yes
- **THEN** `openspec/config.yaml` is created with `schema: spec-driven`, `skillsScope: project`, the context pointer and the tasks rule, and a re-run shows it as `same`

#### Scenario: Config named config.yml
- **GIVEN** a project with `openspec/config.yml` and no `config.yaml`
- **WHEN** the starter plans
- **THEN** `config.yml` is the file shown as a `CHANGE` (or a conflict for `skillsScope: global`), and no `config.yaml` is created

#### Scenario: Project set to global
- **GIVEN** a project whose `openspec/config.yaml` has `skillsScope: global`
- **WHEN** the starter plans
- **THEN** it reports a conflict that names the line found (`skillsScope: global`), the line to set instead and the per-project rule, changes nothing, and offers no OpenSpec skills update (its dry run isn't run)

### Requirement: Kit 2 needs OpenSpec 2.1 or newer
With an OpenSpec CLI older than 2.1 on the machine, the starter SHALL NOT plan `openspec init`. Its plan SHALL say that this kit version needs OpenSpec 2.1 or newer (with the tested version), that open OpenSpec changes should be finished before updating, and give the install command. It SHALL run nothing for the CLI.

#### Scenario: New project on OpenSpec 1.x
- **GIVEN** an empty folder and OpenSpec 1.14.3 on the machine
- **WHEN** the starter plans
- **THEN** `openspec init` is not planned, and the plan has the "needs OpenSpec 2.1 or newer" warning with the advice to finish open OpenSpec changes first and the install command

#### Scenario: OpenSpec version can't be read
- **GIVEN** an empty folder and an `openspec --version` that exits 0 but prints no version
- **WHEN** the starter plans
- **THEN** `openspec init` is not planned, and the plan warns that it couldn't read the version, with what was printed, that the kit needs OpenSpec 2.1 or newer, and the install command

#### Scenario: Existing project on OpenSpec 1.x
- **GIVEN** a project with `openspec/config.yaml` and OpenSpec 1.14.3 on the machine
- **WHEN** the starter plans
- **THEN** the "needs OpenSpec 2.1 or newer" warning is shown, and `skillsScope` is not added to the config (1.x doesn't know the key)

#### Scenario: No OpenSpec at all
- **GIVEN** an empty folder and no `openspec` on the machine
- **WHEN** the starter runs
- **THEN** it reports OpenSpec as a missing prerequisite, as before

## MODIFIED Requirements

### Requirement: First step after setup
The starter's summary SHALL end with one next step. On a project with no notes, PRDs or changes yet, it SHALL name two first steps: `/kit:capture` to save ideas and notes, or `/openspec-explore` to explore an idea the user already has. Otherwise it SHALL name `/kit:next`.

#### Scenario: New project
- **GIVEN** a fresh setup in a project with no notes, PRDs or changes
- **WHEN** the summary ends
- **THEN** it names `/kit:capture` and `/openspec-explore`, each with what it's for, and not `/kit:next`

#### Scenario: OpenSpec init was skipped
- **GIVEN** a fresh setup where the plan had `SKIP openspec` (OpenSpec older than 2.1)
- **WHEN** the summary ends
- **THEN** the next step is to finish open OpenSpec changes, update OpenSpec with the command from the warning and run `/kit:start` again; the `/openspec-*` line is left out and the last line is "**Have fun!**"

#### Scenario: Where the opsx commands come from
- **WHEN** the summary ends, on a new project or not
- **THEN** after the next step there is one line naming OpenSpec as a link (not the full URL) and `/kit:next` as the guide through explore, propose, apply and archive, and the last line is "**Have fun!**"

### Requirement: Re-sync brings tools to the tested version
On a re-sync, a project tool whose recorded version is older than the version the kit tested SHALL be shown as an update with its command, and updated only on the same yes as installs. A newer one SHALL be named, never downgraded. OpenSpec skills that OpenSpec's own update would change (its dry run reports changes) SHALL be updated the same way; a CLI older than tested SHALL be a warning.

#### Scenario: Old Impeccable
- **GIVEN** a kit project with Impeccable 4.5.0 and a registry that tested 4.6.0
- **WHEN** the starter plans a re-sync
- **THEN** the plan shows `UPDATE impeccable` from 4.5.0, tested 4.6.0, with its update command, and the tools question is asked

#### Scenario: Files only
- **WHEN** the user picks "Files only" on that re-sync
- **THEN** no update command runs and the summary lists Impeccable as left alone

#### Scenario: Newer than tested
- **GIVEN** Impeccable 4.7.0 and a tested 4.6.0
- **WHEN** the starter plans
- **THEN** Impeccable counts as present, the plan says it's newer than the kit tested, and nothing is updated

#### Scenario: Old OpenSpec skills
- **GIVEN** a project whose OpenSpec skills `openspec update --dry-run` would change (for example 1.x skills and `/opsx:` command files, with OpenSpec 2.2.0 on the machine)
- **WHEN** the starter plans a re-sync
- **THEN** the plan shows `UPDATE openspec-skills` with `openspec update`, and says it also removes skills outside the machine's OpenSpec profile and the old `/opsx:` command files

#### Scenario: Current OpenSpec skills
- **GIVEN** a project where `openspec update --dry-run` reports no changes
- **WHEN** the starter plans a re-sync
- **THEN** no `openspec-skills` update is shown

#### Scenario: Skills check skipped on an old CLI
- **GIVEN** OpenSpec 1.14.3 on the machine (no `--dry-run`) and a tested 2.2.0
- **WHEN** the starter plans a re-sync
- **THEN** it does not run the dry run, shows no `openspec-skills` line, and the CLI-older warning is shown instead

#### Scenario: Skills check fails
- **GIVEN** the dry run exits with an error, runs past its time limit, or prints output the kit can't read
- **WHEN** the starter plans a re-sync
- **THEN** the plan shows one line "Couldn't check OpenSpec skills" with the first error line and the command to run by hand, nothing is written for the skills, and the rest of the re-sync goes on

#### Scenario: Old OpenSpec CLI
- **GIVEN** OpenSpec 1.14.3 on the machine and a tested 2.2.0
- **WHEN** the starter plans
- **THEN** the plan warns that this kit version needs OpenSpec 2.1 or newer (tested 2.2.0), that open OpenSpec changes should be finished before updating, and gives the install command; it runs nothing for it

#### Scenario: OpenSpec 2.x older than tested
- **GIVEN** OpenSpec 2.1.0 on the machine and a tested 2.2.0
- **WHEN** the starter plans
- **THEN** the plan warns that the CLI is older than the kit tested, with its install command, and runs nothing for it
