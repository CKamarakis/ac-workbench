## ADDED Requirements

### Requirement: Heads-up when the roadmap changed on main
`/kit:next` and `/kit:status` SHALL show at most 3 lines naming what changed in the roadmap on the main branch since the current branch started: the order, a milestone file, or a new drift entry. The session's track SHALL come first, and more than 3 changes SHALL end with "and N more". They SHALL read git refs already on the machine, never fetch, and store nothing. A hint to fetch, when the last fetch is over a day old, is one extra line.

#### Scenario: Order changed on main
- **GIVEN** Bob moved `M6` before `M7` on main after Alice's branch started
- **WHEN** Alice runs `/kit:next` on her branch
- **THEN** she sees one line like "Since you branched, main changed the roadmap: M6 moved before M7"

#### Scenario: Track first
- **GIVEN** Alice's session track is `M7`, and main changed `M4`'s and `M7`'s milestone files since her branch started
- **WHEN** she runs `/kit:status`
- **THEN** the `M7` line comes first

#### Scenario: Nothing changed
- **GIVEN** main has no roadmap change since the branch started
- **WHEN** the user runs `/kit:next`
- **THEN** no heads-up line is shown

#### Scenario: Branch updated
- **GIVEN** a heads-up was shown
- **WHEN** the user merges or rebases main into the branch and runs `/kit:next` again
- **THEN** no heads-up line is shown

#### Scenario: No main to compare
- **GIVEN** the user is on main itself, or the repo has no main or master branch
- **WHEN** the user runs `/kit:next`
- **THEN** no heads-up line is shown

#### Scenario: Last fetch is old
- **GIVEN** main is `origin/main` and the last `git fetch` was 3 days ago
- **WHEN** the user runs `/kit:next` on a branch
- **THEN** one line says main may be out of date and suggests `git fetch`, and nothing is fetched

#### Scenario: More than 3 changes
- **GIVEN** main changed 5 milestone files since the branch started
- **WHEN** the user runs `/kit:status`
- **THEN** 3 lines are shown, the last ending with "and 2 more"

### Requirement: Rebuild advice for a generated page in conflict
When the docs page (`<knowledge>/docs/index.html`) or the reports page has a merge conflict, `/kit:next` SHALL say to rebuild it with its command instead of merging it by hand.

#### Scenario: Docs page in conflict
- **GIVEN** a merge left `knowledge/docs/index.html` with a conflict
- **WHEN** the user runs `/kit:next`
- **THEN** it says to rebuild the page with `docs.mjs build` and mark it resolved, rather than edit the conflict
