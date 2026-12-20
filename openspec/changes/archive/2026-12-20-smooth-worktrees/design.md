# Design

## Context

- Worktree builds are the kit's default safeguard for risky changes. The routing block tells the agent to create one with `git worktree add`, enter it with `EnterWorktree`, and later remove it with `git worktree remove`.
- Everything else (dependencies, env files, generated types) is left to the agent, and on Windows the removal often fails.
- M35 (another session) owns `verify.mjs`, `close.mjs`, the verify skill and the safeguard options. This change first left them alone. On the user's word (2026-12-20) it then changed one line in each of close, the close skill and the verify skill so they use the worktree script and `.kit-tmp/` (D9). `verify.mjs` and the safeguard options stay untouched.
- The user asked to keep it simple: the basic scope, no extra options.

## Goals / Non-Goals

**Goals**
- One command sets up a worktree, and one command removes it, on Windows first.
- The archive gate reacts only to a real archive command.
- Long requirements are caught in `/kit:ready`.

**Non-Goals**
- Other package managers' special cases beyond picking the install command from the lockfile.
- Other code generators than `next typegen` (no per-project setup list).
- Fixing `EnterWorktree`'s "git not found" error: it is Claude Code's, not the kit's.
- Killing processes that hold files open.

## Decisions

### D1. Dependencies: link when the lockfile matches, else install

- When the main checkout has `node_modules` and its lockfile has the same bytes as the worktree's, `setup` links `node_modules` to it (a junction on Windows, a symlink elsewhere). That is instant.
- Otherwise it runs the install the lockfile names: `npm ci`, `pnpm install --frozen-lockfile`, `yarn install --frozen-lockfile` or `bun install --frozen-lockfile`.
- No link in a workspace project (each package has its own `node_modules`, which a root link misses) or a Prisma project (`prisma generate` writes into `node_modules`, so it would change the main checkout's). Both install for real. Found by the code review at verify.
- No lockfile: nothing is installed. `npm install` would write a new `package-lock.json`, and remove would then refuse the worktree for it.
- No `package.json`: nothing to do.
- Why not always install: about 80 seconds each time, for the common case where nothing changed.
- Alternative not taken: a flag to force an install. The agent can run the install itself when a link causes trouble.

### D2. Env files: copy only what is ignored and missing

- Copy each `.env*` file in the main checkout's root that git ignores (`git check-ignore`) and that the worktree doesn't have.
- Never overwrite, never print the contents. Output names the files copied.

### D3. Generated types: `next typegen` only

- Run it when `package.json` lists `next` in its dependencies. A failure is reported, not fatal: setup still succeeds.

### D4. Review diff in `.kit-tmp/`

- `setup` creates `.kit-tmp/` in the worktree root with a `.gitignore` holding `*`. It ignores itself, so no project's `.gitignore` changes.
- It sits inside the worktree, where isolation allows writes. Checked on 2026-12-20 in a real `EnterWorktree` session: writing `.kit-tmp/kit-review.diff` worked, with the Write tool and with a shell redirect. Writing into the shared `.git` was refused ("This session is isolated in the worktree").
- The verify skill saves a large diff to `.kit-tmp/kit-review.diff` and creates the folder with its `.gitignore` when it isn't there (D9).

### D5. Safe removal

Order, stopping at the first refusal with a plain message:
1. Refuse when the session's folder is inside the worktree (Windows can't delete it): "Run ExitWorktree first." Refuse a locked worktree too, before anything is deleted, since git won't remove it without `--force`.
2. Refuse when `git status --porcelain` in the worktree lists anything, and name the files.
3. If `node_modules` is a link, remove the link only (`fs.unlinkSync`, never a recursive delete).
4. Delete `.next` with `fs.rmSync` (recursive, retries). Node's file calls handle long Windows paths, where git's don't without `core.longpaths`. Checked 2026-12-19 on Windows 11: with a 416-character path in `.next`, plain `git worktree remove` failed with "Filename too long", dropped the worktree from its list and left the folder. The script deleted the same tree (task 1.4 test).
5. `git worktree remove <path>` without `--force`. If git dropped the worktree from its list but left the folder, delete the folder with `fs.rmSync`.
6. `git branch -d wt/<name>` (never `-D`). A branch that isn't merged stays, and the message says so.
- A locked file: report the error and the file, and say a running dev server or terminal may hold it.
- **Leftover:** a folder `.claude/worktrees/<change>` that git no longer lists (it failed half-way, as above) is removed the same way, link first, when `--change` names it, or `--path` points at it (close passes the path). Git deletes the worktree's `.git` file before it fails and keeps the branch `wt/<change>`. A folder with a `.git` file, or without that branch, isn't a leftover, so it is refused, never deleted.
- Lockfiles are compared with line endings ignored: in the trial, git checked the worktree's copy out with CRLF while the main checkout had LF.

### D8. A small skill is the entry point

- The routing block lives in each project's CLAUDE.md, where `${CLAUDE_PLUGIN_ROOT}` isn't filled in. Projects reach kit scripts only through skills (as `/kit:visual-check` does).
- So `/kit:worktree` is a thin skill: the two commands, what to tell the user, and never a forced fallback. Found while building, not in the first plan.

### D6. Archive gate: quoted text counts only when it goes to a shell

- Today every command's quoted text is searched, except printing commands (`echo`, `git`, `gh`). That catches harmless notes, greps and heredocs.
- New rule: for every command, read only the unquoted words and subshells (as for printing commands today). Read the quoted text too when the command is a shell taking a script: `bash`/`sh`/`zsh -c`, `powershell`/`pwsh -Command`/`-c`, `cmd /c`, `eval`, `Invoke-Expression`/`iex`.
- Heredoc bodies are skipped unless the heredoc feeds a shell (`bash <<EOF`, `sh <<EOF`).
- Risk: an archive hidden in a form not listed slips through. Accepted: the gate is a guard for honest mistakes, and the cases above cover the forms seen.

### D7. Ready always validates

- Step 8 of the ready skill runs `openspec validate <name> --strict` every time, not only after an edit. OpenSpec 2.4.1 already warns about requirements over 500 characters in a change (`validator.js`), and `--strict` makes that fail.
- A too-long requirement: move examples into scenarios, or split it into requirements that each state one behaviour.

### D9. Close, verify and the next-step reminder use the script

- The close skill removes the worktree with `worktree.mjs remove --path <path>` from the main checkout, never with plain git. The close summary and the `/kit:next` reminder say to remove a leftover worktree with `/kit:worktree`.
- The verify skill saves a large review diff to `.kit-tmp/kit-review.diff`, the folder D4 checked.
- These were M35 loose ends. The user asked to fix them here instead of listing them. Each is a one-line change, so the merge with M35 stays small.

## Risks / Trade-offs

- **A linked `node_modules` is shared** with the main checkout. An install in the worktree would change the main one. The routing line says to replace the link with a real install before adding a dependency. Turbopack may refuse a `node_modules` linked from outside the project: the Next.js docs say files outside the project root are not resolved by default (https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack). It was seen working in Acme, so the link stays the default (**unverified** for other projects). The skill says to replace the link with a real install when a build can't find a module.
- **Isolation may still refuse `.kit-tmp/`.** Task 1.5 checks it first. If refused, fall back to the session scratchpad and say so in the routing.
- **The auto-mode classifier refused removals before.** A named kit script may fare better, but that can't be promised.
