## ADDED Requirements

### Requirement: Private words checked in worktrees
When a commit is made in a git worktree that has no `.private-words` list of its own (the list is gitignored, so a new worktree has none), the private-words check SHALL use the main checkout's list, and SHALL block listed words the same way.

#### Scenario: Listed word in a worktree commit
- **GIVEN** a repo with a `.private-words` list in its main checkout, and a worktree of it with no list
- **WHEN** a commit in the worktree adds a line with a listed word
- **THEN** the commit is blocked, naming the file and not the word
