---
name: worktree
description: Set up or remove a build worktree with one command - create .claude/worktrees/<change> on branch wt/<change> with its packages (linked or installed), the project's .env files and Next.js types ready, or set up a worktree that already exists. Remove one safely on Windows (long paths, the .next folder, a linked node_modules), never forced. Use when /openspec-apply-change builds in a worktree (the routing block's Safeguards rule), after the merge back when the user says yes to removing it, or when the user asks to set up, fix or remove a worktree.
---

# Kit worktree

## Set up

New worktree for a change, from the current branch, in the main checkout:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/worktree.mjs" add --dir . --change <change>
```

A worktree that already exists (made by `EnterWorktree` or by hand): `setup --dir <worktree path>`.

What it does, and what to tell the user:
- **Packages:** links the main checkout's `node_modules` when the lockfile is the same, otherwise installs. A workspace or Prisma project always installs for real, and with no lockfile nothing is installed (say so). If a Next.js build or dev server in the worktree can't find a module, or says a symlink points outside the root, the link is the cause: delete the link (never the folder it points to) and run the install. A linked `node_modules` is shared with the main checkout, so before adding or updating a dependency in the worktree, delete the link and run a real install there.
- **Env files:** copies the main checkout's gitignored `.env*` files the worktree lacks. It never overwrites one and never prints what's in them.
- **Types:** runs `next typegen` in a Next.js project. A failure there is reported and setup still finishes.
- **Review folder:** `.kit-tmp/` in the worktree, never committed. Save a large review diff there (`.kit-tmp/kit-review.diff`), not in `.git`, which worktree isolation refuses.
- A step marked `failed`: say which one and why, in one line, and carry on.

Then enter it with `EnterWorktree` and give the user its full path, as the routing block says.

## Remove

Only after the merge back and the user's yes. Leave the worktree first (`ExitWorktree`), then from the main checkout:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/worktree.mjs" remove --dir . --change <change>
```

- It removes a linked `node_modules` as a link only, deletes `.next` (long Windows paths included), then the worktree and its branch, never forced.
- It also clears a leftover folder git already dropped after "Filename too long".
- **`refused:`** tell the user what it names (uncommitted or untracked files, the session still inside, a locked file) and remove nothing by hand. Never fall back to `git worktree remove --force`, `rm -rf` or `git branch -D`.
- **Branch kept, not merged:** say so. The user decides.
