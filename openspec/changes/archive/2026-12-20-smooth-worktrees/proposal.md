# Proposal

Milestone: M36

## Why

A month of building Acme in worktrees showed where they still hurt (private trial notes, 2026-12-19):

- **Setup by hand in nearly every change.** The agent linked `node_modules` or ran an install, copied `.env.local` and ran `next typegen` itself. Without the env file, integration tests refused to start (7 changes). Without typegen, the type check failed on Next.js types (3 cases).
- **Removal failed about 20 times** on Windows: "Filename too long", "Directory not empty", "Permission denied". Leftover folders were deleted by the user by hand.
- **The review diff can't be saved where verify says.** `<git-dir>/kit-review.diff` sits in the main `.git` folder in a worktree, and worktree isolation refuses writes there (4 changes).
- **The archive gate still fires on quoted text** of commands other than `echo`, `git` and `gh`. Seen with a loose-end note that named `openspec archive <change>`. Reproduced on 2026-12-19 with kit 2.4.0. The worktree part of kit issues #1 and #4 was already fixed in 2.0.1.
- **Long requirements are found at the archive.** Over 30 requirements had to be split there for OpenSpec's 500-character limit. `/kit:ready` only validates after it edits something, so a change it didn't edit is never checked.

## What Changes

- **New script `worktree.mjs`** with three commands:
  - `add --change <name>`: creates `.claude/worktrees/<name>` on branch `wt/<name>`, then sets it up.
  - `setup`: links the main checkout's `node_modules` when the lockfile is the same (otherwise installs), copies the gitignored `.env*` files the worktree lacks, and runs `next typegen` in a Next.js project.
  - `remove`: removes a worktree safely on Windows. It unlinks `node_modules` without following it, deletes `.next` with Node (long paths, retries), then runs `git worktree remove` and `git branch -d`. Never forced.
- **New skill `/kit:worktree`:** the entry point to the script, because the routing block in a project's CLAUDE.md can't name a kit script's path (design D8).
- **Review diff location:** `.kit-tmp/` in the worktree root, a folder that ignores itself. `setup` creates it.
- **Archive gate:** quoted text and heredoc bodies count only when they are handed to a shell (`bash -c`, `pwsh -Command`, `cmd /c`, `eval`, `bash <<EOF`).
- **`/kit:ready`:** runs `openspec validate <name> --strict` every time, and splits a requirement that is too long.
- **Routing block:** the worktree rule uses `/kit:worktree` to set up and to remove.

```
/openspec-apply-change (worktree chosen)
  └─ worktree.mjs add --change x ─► git worktree add ─► setup
                                                   ├─ node_modules: link or install
                                                   ├─ .env* copied
                                                   ├─ next typegen
                                                   └─ .kit-tmp/ (review diff)
merge back
  └─ worktree.mjs remove --change x ─► clean? ─► unlink node_modules ─► delete .next
                                              ─► git worktree remove ─► git branch -d
```

## Capabilities

### New Capabilities

- `worktrees`: setting up and removing a build worktree with one script.

### Modified Capabilities

- `quality-gates`: the archive gate ignores quoted text unless it goes to a shell.
- `build-readiness`: strict validation on every readiness check.
- `skill-routing`: the worktree rule names the script, and the next-step reminder for a leftover worktree names `/kit:worktree`.
- `change-close`: close removes the worktree with the script.

## Impact

- Code: new `plugins/kit/scripts/worktree.mjs` and `plugins/kit/skills/worktree/SKILL.md` (with `evals/worktree/cases.yaml` and a README row), `plugins/kit/hooks/archive-gate.mjs`, `plugins/kit/scripts/lanes.mjs`, `plugins/kit/skills/ready/SKILL.md` (step 8 only).
- Tests: new `tests/kit/worktree.test.mjs`, plus `hooks.test.mjs`, `lanes.test.mjs` and the routing golden file.
- Also, on the user's word: one line each in `close.mjs`, `next.mjs`, the close skill and the verify skill, so they use the worktree script and `.kit-tmp/` (design D9). `verify.mjs` and the safeguard options stay untouched.
- No version bump or CHANGELOG entry here (the user's call at release).
