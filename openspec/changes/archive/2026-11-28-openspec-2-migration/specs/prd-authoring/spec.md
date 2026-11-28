## MODIFIED Requirements

### Requirement: Ready PRD hands off to planning
The project's routing rules SHALL direct the proposal step to take one PRD as its main input. With one candidate PRD, it uses that one. With several, it takes the most recently updated one, names it, and lists the others so the user can switch; when the user's words point to none of them, it asks. A PRD that isn't `Ready` SHALL get a one-line note, never a stop. The resulting proposal SHALL record the PRD's path and the commit it was read at. The PRD's `change` field SHALL be set to the new change's name, and its status SHALL move to `Building` only after the user confirms.

#### Scenario: Proposal from Ready PRD
- **WHEN** the user runs `/openspec-propose` in a project with a Ready PRD `prds/gift-cards.md`
- **THEN** the proposal cites `knowledge/prds/gift-cards.md` and the commit it was read at

#### Scenario: Status after proposal
- **WHEN** the proposal is created and the user confirms
- **THEN** the PRD's `change` names the change, and its status is `Building`

#### Scenario: Several PRDs
- **GIVEN** two PRDs, `prds/new.md` updated after `prds/old.md`
- **WHEN** the user runs `/openspec-propose` without naming one
- **THEN** the proposal step takes `new`, says so, and names `old` as the other choice; nothing blocks

#### Scenario: Draft PRD
- **WHEN** the user proposes from a PRD whose status is `Draft`
- **THEN** the proposal step notes in one line that it isn't Ready and goes on

### Requirement: Proposal from a part
When the proposal step takes a part as its PRD, the proposal SHALL record two lines: `PRD: <part path> @ <commit>` and `PRD parent: <parent path> @ <commit>`, each commit read the same way as for a single PRD. After the proposal, the offer to set `change` and `Building` SHALL apply to the part, not the parent.

#### Scenario: Proposal lines from a part
- **WHEN** the user runs `/openspec-propose` from Ready part `prds/acme-v1/part-b.md`
- **THEN** the proposal has `PRD: knowledge/prds/acme-v1/part-b.md @ <commit>` and `PRD parent: knowledge/prds/acme-v1.md @ <commit>`

#### Scenario: Part linked to a milestone
- **WHEN** the user links part `prds/acme-v1/part-b.md` to milestone M3 with the roadmap's `link --kind prd`
- **THEN** the link is saved and the roadmap check reports no problem

#### Scenario: Link to a PRD that doesn't exist
- **GIVEN** no file `prds/acme-v1/nope.md`
- **WHEN** the user runs `link --kind prd --value acme-v1/nope`
- **THEN** the roadmap says there is no PRD `acme-v1/nope` and writes nothing

#### Scenario: Link stored in one form
- **WHEN** the user links `acme-v1/part-b`, `prds/acme-v1/part-b.md` or `knowledge/prds/acme-v1/part-b.md`
- **THEN** the milestone stores `prds/acme-v1/part-b.md` once
