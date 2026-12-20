# worktrees Specification

## Purpose

A build worktree is ready to work in with one command, and goes away safely with one command. Setup brings the packages, the project's `.env` files, the generated Next.js types and a folder for review diffs that worktree isolation allows. Removal works on Windows (long paths, `.next`, a linked `node_modules`), never forces, and never deletes the main checkout's packages.

## Requirements

### Requirement: Worktree setup in one command
The kit SHALL offer, through the `/kit:worktree` skill, one command that creates a build worktree at `.claude/worktrees/<change>` on branch `wt/<change>` and sets it up, and one that sets up an existing worktree. Setup SHALL make the dependencies usable, copy the main checkout's gitignored `.env*` files the worktree lacks, run `next typegen` in a Next.js project, and print the worktree's full path.

#### Scenario: New worktree for a change
- **GIVEN** a project whose main checkout has `node_modules`, a lockfile and a gitignored `.env.local`
- **WHEN** the agent runs `worktree.mjs add --change add-x`
- **THEN** `.claude/worktrees/add-x` exists on branch `wt/add-x`, has `node_modules` and `.env.local`, and the output names its full path

#### Scenario: Project without package.json
- **WHEN** setup runs in a worktree with no `package.json`
- **THEN** it skips dependencies and type generation and still succeeds

### Requirement: Dependencies linked or installed
Setup SHALL link the worktree's `node_modules` to the main checkout's when both lockfiles have the same content, unless the project is a workspace project or uses Prisma. Otherwise it SHALL run the install the lockfile names, such as `npm ci`. With no lockfile it SHALL install nothing and say so, because an install would write a new lockfile into the worktree.

#### Scenario: Same lockfile
- **GIVEN** the worktree's `package-lock.json` matches the main checkout's
- **WHEN** setup runs
- **THEN** `node_modules` is a link to the main checkout's and nothing is installed

#### Scenario: Lockfile changed
- **GIVEN** the worktree's lockfile differs from the main checkout's
- **WHEN** setup runs
- **THEN** it runs `npm ci` in the worktree and creates no link

#### Scenario: Workspace or Prisma project
- **GIVEN** the project's `package.json` has `workspaces`, or depends on `prisma`
- **WHEN** setup runs with the same lockfile
- **THEN** it installs for real, creates no link, and says why

#### Scenario: No lockfile
- **GIVEN** the project has `package.json` but no lockfile
- **WHEN** setup runs
- **THEN** it installs nothing and says to install the packages by hand if the build needs them

### Requirement: Env files copied, never overwritten
Setup SHALL copy only `.env*` files from the main checkout's root that git ignores and the worktree lacks. It SHALL NOT overwrite a file and SHALL NOT print any file's contents.

#### Scenario: Env file already in the worktree
- **GIVEN** the worktree already has its own `.env.local`
- **WHEN** setup runs
- **THEN** that file is unchanged

#### Scenario: Tracked env file
- **GIVEN** `.env.example` is tracked by git
- **WHEN** setup runs
- **THEN** it isn't copied (the checkout already has it)

### Requirement: Type generation doesn't stop setup
When the project lists `next` in its dependencies, setup SHALL run `next typegen`. A failure SHALL be reported in the output and SHALL NOT make setup fail.

#### Scenario: Typegen fails
- **WHEN** `next typegen` exits with an error
- **THEN** setup reports it and finishes with the other steps done

### Requirement: Review diff folder inside the worktree
Setup SHALL create `.kit-tmp/` in the worktree root holding a `.gitignore` with `*`, so a review diff can be saved inside the worktree and is never committed.

#### Scenario: Diff saved in the worktree
- **WHEN** the agent writes `.kit-tmp/kit-review.diff` after setup
- **THEN** `git status --porcelain` in the worktree lists nothing new

### Requirement: Safe worktree removal
The kit SHALL offer one command that removes a worktree and its branch without forcing. It SHALL refuse, naming the reason, when the session's folder is inside the worktree or when the worktree has uncommitted or untracked files. Before git removes the worktree, it SHALL remove a linked `node_modules` as a link only and delete `.next` with long-path-safe file calls.

#### Scenario: Clean worktree with a linked node_modules
- **GIVEN** a worktree with no changes, a linked `node_modules` and a `.next` folder holding a path over 260 characters
- **WHEN** the agent runs `worktree.mjs remove --change add-x`
- **THEN** the folder and the merged branch `wt/add-x` are gone, and the main checkout's `node_modules` is untouched

#### Scenario: Untracked file
- **GIVEN** the worktree has an untracked `notes.md`
- **WHEN** remove runs
- **THEN** it names `notes.md` and removes nothing

#### Scenario: Session inside the worktree
- **WHEN** remove runs from inside the worktree
- **THEN** it says to run `ExitWorktree` first and removes nothing

#### Scenario: Leftover after git failed
- **GIVEN** git dropped `.claude/worktrees/add-x` from its list after "Filename too long" and left the folder, with a linked `node_modules`
- **WHEN** the agent runs `worktree.mjs remove --change add-x`
- **THEN** the folder and the merged branch are gone, and the main checkout's `node_modules` is untouched

#### Scenario: Folder that isn't a leftover
- **GIVEN** `.claude/worktrees/add-x` isn't in git's list but still has a `.git` file, or there is no branch `wt/add-x`
- **WHEN** the agent runs `worktree.mjs remove --change add-x`
- **THEN** it refuses and removes nothing

#### Scenario: Locked worktree
- **GIVEN** the worktree is locked with `git worktree lock`
- **WHEN** the agent runs remove
- **THEN** it refuses before anything is deleted

#### Scenario: Branch not merged
- **GIVEN** `wt/add-x` has commits the current branch doesn't
- **WHEN** remove runs
- **THEN** the worktree folder is removed, the branch stays, and the output says it isn't merged
