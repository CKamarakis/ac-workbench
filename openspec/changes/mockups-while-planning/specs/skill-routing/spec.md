## ADDED Requirements

### Requirement: Mockups while planning

While exploring, writing a PRD or planning a change, the routing block SHALL tell Claude to offer a rough local page when a layout is hard to picture, and to make it on a yes or when the user asks. The page SHALL be written inside the git folder (`git rev-parse --git-dir`), never committed, or to the session's scratch folder outside a git repository, and opened on the user's computer. What was decided SHALL go into the planning text, and the mockup SHALL NOT be kept.

#### Scenario: Layout hard to picture
- **GIVEN** the user is planning a settings screen with tabs, a list and a side panel
- **WHEN** it isn't clear how they sit together
- **THEN** Claude offers a rough mockup once, and on a yes writes `kit-mockup.html` inside the git folder and opens it

#### Scenario: User asks to see it
- **WHEN** the user says "show me how that would look" while planning
- **THEN** Claude makes the mockup without asking again

#### Scenario: Nothing left behind
- **WHEN** the user has seen the mockup and the planning goes on
- **THEN** `git status` shows no new file, and what was decided is in the explore record, the PRD or the design

#### Scenario: No layout to picture
- **WHEN** the planning is about a script, a rule or a flow with no screen
- **THEN** no mockup is offered
