# Spec Delta

## ADDED Requirements

### Requirement: PRD gaps reported as advice
`prd-check` SHALL report a gap for each main section that is missing, empty, or still holds only the template's help text. The main sections are Problem, Users, Goals and success measures, Scope and Requirements for a PRD, and Scope, Requirements and Done when for a part. Gaps SHALL NOT make a PRD invalid or change the exit code.

#### Scenario: Empty section
- **GIVEN** a valid Draft PRD whose Users section has no text
- **WHEN** `prd-check` runs
- **THEN** it reports a gap that names Users as empty, the PRD is still `ok`, and the exit code is 0

#### Scenario: Template text left in
- **GIVEN** a PRD just created from the template, with nothing filled in
- **WHEN** `prd-check` runs
- **THEN** it reports each main section as still holding the template's help text

#### Scenario: Section missing
- **GIVEN** a Draft PRD with no "Goals and success measures" heading
- **WHEN** `prd-check` runs
- **THEN** it reports that section as missing, and the PRD is still `ok`

#### Scenario: Part checked for its own sections
- **GIVEN** a Draft part with Scope, Requirements and Done when filled in
- **WHEN** `prd-check` runs
- **THEN** no gap is reported for Problem, Users or Goals, which live in the parent

#### Scenario: Filled PRD
- **GIVEN** a Draft PRD with text of its own in every main section
- **WHEN** `prd-check` runs
- **THEN** no gap is reported

### Requirement: Gaps stay out of other output
The kit SHALL report gaps only in `prd-check`, and only for PRDs and parts in `Draft`, `Review` or `Ready`. The knowledge listing, `/kit:next` and `/kit:status` SHALL NOT show them.

#### Scenario: PRD already being built
- **GIVEN** a `Building` PRD with an empty Users section
- **WHEN** `prd-check` runs
- **THEN** no gap is reported

#### Scenario: Listing unchanged
- **GIVEN** a Draft PRD with two gaps
- **WHEN** `list` runs
- **THEN** its output has no line about the gaps

### Requirement: Evidence check after a draft
After drafting a PRD, or changing its Problem, Users or Goals, the PRD skill SHALL rate the problem, the users and the evidence as `ok` or `weak`, with a one-line reason for each. Evidence is a cited note, a number with its source, or something the user saw first-hand. For each weak one the skill SHALL offer to answer it now, keep it as an open question, or go on. Going on SHALL write nothing.

#### Scenario: No evidence in the notes
- **GIVEN** a draft whose only note says "people would love gift cards"
- **WHEN** the skill rates it
- **THEN** evidence is `weak`, the reason says no one has been shown to have the problem, and the three choices are offered

#### Scenario: The user's own experience counts
- **GIVEN** a note in which the user says they lost two orders last month because of this problem
- **WHEN** the skill rates the draft
- **THEN** evidence is `ok`, and the reason names that note

#### Scenario: User goes on
- **GIVEN** evidence rated `weak`
- **WHEN** the user picks "go on"
- **THEN** the PRD is unchanged, and the skill doesn't ask again for the same text

### Requirement: Fresh review offered before Ready
When the user wants to mark a PRD Ready, the PRD skill SHALL offer a fresh review once, and SHALL say that it uses extra tokens. It SHALL also run the review when the user asks for one at any status. It SHALL NOT start a review without a yes. After a no, the status change SHALL go ahead as usual.

#### Scenario: Offered before Ready
- **GIVEN** a Draft PRD with no open questions
- **WHEN** the user asks to mark it Ready
- **THEN** the skill offers the review before changing the status

#### Scenario: Declined
- **WHEN** the user says no to the review
- **THEN** no reviewer runs, and the status becomes Ready on the user's yes

#### Scenario: Asked for directly
- **WHEN** the user says "challenge this PRD"
- **THEN** the review runs without another question

### Requirement: Reviewer works alone and read-only
The review SHALL be done by one agent that can only read files and gets the PRD's path, its parent's path for a part, and its sources, with no account of the conversation. It SHALL look from seven angles: value, users, scope, feasibility, missing cases, safety and privacy, and the case for not building it.

#### Scenario: Reviewer can't write
- **WHEN** the reviewer runs
- **THEN** it has no tool that can change a file or run a command

#### Scenario: Reviewing a part
- **GIVEN** part `acme-v1/part-a`
- **WHEN** it is reviewed
- **THEN** the reviewer reads the parent's Problem, Users and Goals too, and doesn't report them as missing from the part

### Requirement: Findings are specific and few
The reviewer SHALL report at most seven findings, most important first. Each SHALL name the section, the hole, and a question that would close it. It SHALL NOT invent numbers, users, costs or estimates. With nothing worth raising, it SHALL say so and list the angles it checked.

#### Scenario: Two requirements that conflict
- **GIVEN** a PRD where one requirement keeps deleted boards for 30 days and another removes them at once
- **WHEN** it is reviewed
- **THEN** one finding names both requirements and asks which one holds

#### Scenario: Solid PRD
- **GIVEN** a PRD with no real holes
- **WHEN** it is reviewed
- **THEN** the reviewer says it found nothing worth raising and lists the angles it checked

### Requirement: User decides on each finding
The PRD skill SHALL show every finding in full and ask which to keep. Kept findings SHALL be added to Open questions with a per-section update, and then follow the usual questions step. Findings not kept SHALL NOT be written anywhere. The review SHALL NOT change any other section or the status.

#### Scenario: Some kept
- **GIVEN** a review with 5 findings
- **WHEN** the user keeps 2
- **THEN** Open questions gains those 2, nothing else in the PRD changes, and the skill asks whether to go through them now or later

#### Scenario: None kept
- **WHEN** the user keeps no finding
- **THEN** the PRD is unchanged, and the move to Ready can continue
