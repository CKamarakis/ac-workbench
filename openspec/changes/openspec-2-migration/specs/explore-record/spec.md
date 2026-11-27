## ADDED Requirements

### Requirement: Dropping an explore save
When the user says not to keep the explore record the agent just saved, the agent SHALL remove what that save added, and nothing else.

#### Scenario: Save dropped right after the explore
- **GIVEN** the agent saved the record at the end of an explore
- **WHEN** the user says not to keep it
- **THEN** what that save added is removed, and earlier content of the record stays

### Requirement: Nothing saved when nothing was decided
When an explore made no decision and raised no question, the agent SHALL save nothing.

#### Scenario: Explore that settled nothing
- **WHEN** an explore ends with no decision made and no question raised
- **THEN** no explore record is written or changed

## MODIFIED Requirements

### Requirement: Saved at the end of an explore
At the end of `/openspec-explore`, the agent SHALL save or update the record through `/kit:explore-record` by default, without asking, and SHALL show what it wrote (title, sources, new decisions, questions answered, new questions). This is a deliberate exception to "nothing is written without the user's yes" (user, 2026-10-17): the record only grows and nothing depends on it until a PRD is drafted from it.

#### Scenario: Explore with decisions
- **GIVEN** an explore on 2 notes that made 3 decisions and left 1 question
- **WHEN** the explore ends
- **THEN** the agent saves the record through `/kit:explore-record` and shows what it wrote, without asking first

#### Scenario: User drops the save
- **GIVEN** the agent just saved a new record `kit-status` at the end of an explore
- **WHEN** the user says not to keep it
- **THEN** the record file is removed, and the agent says so

#### Scenario: Explore with nothing decided
- **WHEN** an explore ends with no decision and no question
- **THEN** nothing is saved

### Requirement: Reminder when the next stage starts
When the user starts the next stage (a prompt beginning with `/kit:prd`, `/openspec-propose`, the 1.x `/opsx:propose`, or `/kit:next`) in a kit project, a kit hook SHALL add one line to the agent's context: if this session explored something whose record isn't saved, save it with `/kit:explore-record` first. The hook SHALL NOT block the prompt or write anything, and SHALL do nothing outside kit projects or for other prompts.

#### Scenario: Next stage after an unsaved explore
- **GIVEN** a kit project
- **WHEN** the user submits `/kit:prd`
- **THEN** the hook adds the reminder to the agent's context, and the prompt goes through unchanged

#### Scenario: Other prompts
- **WHEN** the user submits "what does this function do?"
- **THEN** the hook adds nothing

#### Scenario: Project still on OpenSpec 1.x skills
- **GIVEN** a kit project whose OpenSpec skills are still 1.x
- **WHEN** the user submits `/opsx:propose add-x`
- **THEN** the hook adds the reminder, the same as for `/openspec-propose`
