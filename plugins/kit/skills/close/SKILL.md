---
name: close
description: Finish an archived OpenSpec change in one go - update the roadmap, rebuild the docs page, offer the report, commit it all, then ask ONE question before merging the worktree back, pushing (to the branch the user names, the project's setting, or the current branch's upstream) and removing the worktree, and end with a short summary. Run again, it does only what's left. Use right after /openspec-archive-change (OpenSpec 2.3 can offer it by itself), when the user says close, finish, wrap up, "close and push to <branch>", or asks to do the usual steps after an archive.
---

# Kit close

The usual follow-ups after an archive, in one step. **Everything that stays on the machine is done first and committed once; then one question covers everything that leaves it** (merge back, push, worktree removal). A second run does only what's left.

```
/kit:close [<change>] ["push to <branch>"]
      |
 close.mjs facts   (archived? verify, worktree, merge, push target, what's left: no tokens)
      |
 roadmap ─► docs page ─► report? ─► ONE commit
      |
 ONE question: "Merge wt/x into main, push main to origin, remove the worktree?"
      |  yes                                   |  no
 merge (ff only) ─► push ─► remove worktree    nothing outward; commands in the summary
      |
 close.mjs summary ─► /kit:next
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" facts --dir . [--change <name>] [--push-to <branch>] --json
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" summary --dir . --change <name> [--push-to <branch>] [--roadmap "<ID> T<n>"] [--docs] [--no-report]
```

## Steps

1. **Facts.** Pass `--change` when the user named one (otherwise the script takes the change archived last and you name it). Pass `--push-to <branch>` when the user named a branch ("close and push to dev"). Read `stop`, `left`, `blocked` and `question`.
   - **`stop`**: show it and stop. A change that isn't archived yet gets no close.
   - **`left` is empty**: say the change is already closed, show the summary (step 7) and stop.
   - **Second run** (`left` lacks `commit`): say what was already done and go straight to what's left.
2. **Roadmap** (only when `roadmap.linked` lists a milestone with open tasks): offer to tick the task this change finished, and to update Now, with the `/kit:roadmap` commands (`roadmap.mjs tick --dir . --id <ID> --task T<n>`, `now --text "..."`). On a yes, write; on a no, move on. With no linked milestone, say so in one line and offer nothing.
3. **Docs page** (only when `docs` is set): rebuild it with `node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs" build --dir .`. No question: it is generated from the specs the archive just updated.
4. **Report** (only when `report` is null): offer `/kit:report` once ("Want a short report of <change> before the commit?"). On a yes, run that skill; it asks for keep itself. On a no, move on and remember it for the summary (`--no-report`).
5. **One commit** with everything that is this close's own (`uncommitted.own`, plus what steps 2-4 wrote): `git add` those paths only, never `-A`, and commit "Close <change>: archive, roadmap, docs page, report" (name only the parts that apply). Name `uncommitted.other` and leave them out.
6. **The one question.** When `question` isn't null, ask it with **AskUserQuestion**, exactly as the facts word it (it names the branch, the push target and its remote): "Yes" and "No". Before asking, name each `blocked` line: those steps are not in the question.
   - **Yes**, in this order, stopping at the first failure:
     1. **Merge back** (when the question has it). In a worktree session: `ExitWorktree` with `keep` first (a worktree session can't run git in the main checkout), then in the main checkout `git merge --ff-only <from>`. If git refuses, name why and stop.
     2. **Push**: `git push <remote> <target>` (add `-u` when the target is new on the remote). **Never** `--force`, never retry. If it fails, name the error and stop: the worktree stays (decision D2).
     3. **Remove the worktree**: `git worktree remove <path>`, then `git branch -d <branch>`. Never `--force` or `-D`. If git refuses (an untracked or changed file, a branch not merged), name what is left and remove nothing more.
   - **No**: do none of them. The summary lists the commands for later.
7. **Summary**: run `close.mjs summary` from the folder you are in now (the main checkout after a merge back), with `--roadmap` and `--docs` for what you did, and show it as printed. It reads the git state now, so it is the truth about what happened. Then offer `/kit:next`.

## Where the push goes

The branch the user names in the request, else `close.push_to` in `.claude/kit.json` (e.g. `{"close": {"push_to": "dev"}}`), else the current branch's upstream (the base branch after a merge back). The question always names it. With no remote, or no upstream and no named branch, nothing is pushed and the summary says why. To set a default for the project, add `close.push_to` to `.claude/kit.json` on the user's yes.

## Rules

- Nothing leaves the machine without the one yes: no merge, push or worktree removal before it.
- Never `--force`, `-D`, `git add -A`, a rebase, or a merge that isn't `--ff-only`.
- Never push to a branch the question didn't name.
- Don't run tests here: verify already did. A verify that isn't `pass` or `overridden` means nothing outward (the facts block it).
- Don't tag or make a release.
