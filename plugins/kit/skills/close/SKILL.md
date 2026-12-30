---
name: close
description: Finish a piece of work in one go - update the roadmap, rebuild the docs page, offer the report, commit it all, then ask ONE question before merging the worktree back, pushing (to the branch the user names, the project's setting, or the upstream), removing the worktree and marking a finished PRD as Shipped and a finished milestone as done, and end with a short summary of what was done and what's left. Works right after an archive, on a change that skipped verify or archive (it asks once whether to do those first), or on a small fix with no OpenSpec change. Run again, it does only what's left. Use right after /openspec-archive-change (OpenSpec 2.3 can offer it by itself), when the user says close, finish, wrap up, "close and push to <branch>", or asks to do the usual steps at the end of a piece of work.
---

# Kit close

The usual steps at the end of a piece of work, in one go. **Everything that stays on the machine is done first and committed once. Then one question covers everything that leaves it** (merge back, push, worktree removal), and marking the PRD as Shipped and the milestone as done when this change finishes them. What the user's OK before merge already named isn't asked again. A second run does only what's left.

Close never blocks. If the flow was skipped (no verify, no archive), it recommends doing that first, the way `/kit:ready` is recommended before apply. On "close anyway" it carries on, and the summary names what's left, once.

```
/kit:close [<change>] ["push to <branch>"]
      |
 close.mjs facts   (the change, skipped steps, worktree, merge, push target, what's left: no tokens)
      |
 skipped verify or archive? ─► ask once: do them first, or close anyway
      |
 roadmap ─► docs page ─► report? ─► pictures? ─► ONE commit
      |
 ONE question: "Merge wt/x into main, push main to origin/main, remove the worktree?"
      |  yes, or named in the OK before merge   |  no
 mark PRD and milestone ─► merge (ff only)      nothing outward, commands in the summary
   ─► push ─► remove worktree
      |
 close.mjs summary (with "Left for you") ─► /kit:next
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" facts --dir . [--change <name>] [--push-to <branch>] --json
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" summary --dir . [--change <name>] [--push-to <branch>] [--roadmap "<ID> T<n>"] [--docs] [--no-report] [--merged "<from> into <base>"] [--removed <path>] [--marked "<what>"] [--ci]
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" mark --dir . --change <folder> [--leave-out prd,milestone]   (after the yes only)
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" take-back --dir . --change <name>   (the user no longer wants what an earlier OK named)
node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" ci --dir . [--json]   (read-only: the CI runs of the pushed commit on GitHub)
```

## Steps

1. **Facts.** Pass `--change` when the user named one. Otherwise the script takes the one that isn't closed yet, else the change archived last, else the only active one, and you name it. Pass `--push-to <branch>` when the user named a branch ("close and push to dev"). Read `change`, `pick`, `skipped`, `left`, `blocked`, `flowQuestion` and `question`.
   - **`stop`** (not a git repository): show it and stop.
   - **`pick`** (several active changes, none archived, none named): ask which one, or "none, just this branch".
   - **`change` is null**: say no OpenSpec change is involved. Skip the roadmap and report steps and close the branch: commit, merge back, push.
   - **`archivedIn`**: the change was archived in that worktree. Say so, and run the git steps there (`git -C <path>` is refused in a worktree session, so tell the user when a step needs to run from that folder).
   - **`left` is empty and nothing was skipped**: say it's already closed, show the summary (step 8) and stop.
   - **Second run** (`left` lacks `commit`): say what was already done and go straight to what's left.
2. **Skipped flow steps** (only when `flowQuestion` isn't null). Ask it once with **AskUserQuestion**: "Do them first (Recommended)" and "Close anyway". On the first, hand off to the step it names (`/kit:verify`, then `/openspec-archive-change`) and stop: close runs again after. On "close anyway", carry on without more comment. Never run verify or tests yourself.
3. **Roadmap** (only when `roadmap.linked` lists a milestone with open tasks): offer to tick the task this change finished, and to update Now, with the `/kit:roadmap` commands (`roadmap.mjs tick --dir . --id <ID> --task T<n>`, `now --text "..."`). Write on a yes, move on on a no. With no linked milestone, say so in one line and offer nothing.
4. **Docs page** (only when `docs` is set): rebuild it with `node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs" build --dir .`. No question: it is generated from the specs.
5. **Report** (only when `change` is set and `report` is null): offer `/kit:report` once ("Want a short report of <change> before the commit?"). On a yes, run that skill. It asks for keep itself. On a no, move on and remember it for the summary (`--no-report`).
5b. **Pictures** (only when `left` has `pictures`, which means the change had a visual check. Spec: visual-check "Pictures kept at close"). Keep up to 3 of the final pictures with the change, or none. The user can't see pictures in the terminal, so **Claude picks and the page shows them**.
   - **The choice made at the visual check** is in the facts, `pictures.mode`:
     - `none`: run `visual.mjs keep --dir . --change <folder> --pick ""` and ask nothing.
     - `claude`: recommend and open the page as below, and run the visibility check below. When `warn` is true, give the public warning in your message. Then keep the recommended pictures without asking. In your message, list what was kept and why, with the page link, and say they can still be swapped before anything is pushed: a second `keep` replaces the first, and removes the pictures no longer picked.
     - `ask` (or a check from before this choice existed): the full step below.
   - List them: `node "${CLAUDE_PLUGIN_ROOT}/scripts/visual.mjs" list --dir . --change <folder> --json`, and look at each one (Read the file).
   - **Recommend up to 3**, each with a one-line reason the user can check. Prefer, in this order: the main screen the change added or changed (desktop, then phone if the phone layout differs), a screen that shows a fix, a state that's hard to see otherwise (dark theme, an empty or error state). Skip near-duplicates and pictures that show personal data. Then save the pick and rebuild the page:
     `node "${CLAUDE_PLUGIN_ROOT}/scripts/visual.mjs" recommend --dir . --change <folder> --rec "<file>::<reason>" [--rec ...]`
   - **Open the page** it prints (`start "" "<path>"` on Windows in Git Bash or cmd, `Start-Process "<path>"` in PowerShell, `open` on macOS, `xdg-open` on Linux), and also give its `file:///` link in your message. The page shows the recommended pictures at the top with their reasons, and every picture with its file name.
   - Check who can see them: `node "${CLAUDE_PLUGIN_ROOT}/scripts/visual.mjs" visibility --dir . --json`. When `warn` is true, say it before the question: "This repository is public (or its visibility couldn't be read), so the pictures you keep will be public once pushed. Check them for real names or data."
   - In your message, list the recommended pictures numbered: file, what it shows, why. Then ask **one** question with **AskUserQuestion**: "Keep these N (Recommended)", "Pick my own", "Keep none".
     - **Pick my own:** ask with a **multi-select**, one option per picture, labelled with its screen and width ("Settings, phone"), up to 4 per question, back to back in the same call. Each option's description says what the picture shows. The page shows the same file names. More than 3 picked: say only 3 can be kept and ask which.
   - Then always run `visual.mjs keep --dir . --change <folder> --pick <a.jpg,b.jpg>` (an empty `--pick` for none). It copies the picks into `<archived change>/pictures/` and remembers the answer, so a second close doesn't ask again.
6. **One commit** with everything that is this close's own (`uncommitted.own`, plus what steps 3-5b wrote, kept pictures included, including `.claude/kit.json` and `.gitignore` when the report step saved its setting): `git add` those paths only, never `-A`, and commit "Close <change>: archive, roadmap, docs page, report, pictures" (name only the parts that apply). Name `uncommitted.other` and leave them out.
7. **The one question.** Run the facts again first: ticking a task or the commit may have changed them. Name each `blocked` line, since those steps are not in the question. Then:
   - **`agreed` lists steps:** the user's OK before merge named them. Say in one line that you go on with them, and don't ask about them again. When the user says stop or no to any of them, run `take-back` and do none of them. The facts then ask the full question.
   - **`question` isn't null:** ask it with **AskUserQuestion**, exactly as the facts word it (it names the branch, the remote and the remote branch): "Yes" and "No". When it names a PRD or a milestone, add "Yes, but leave out the PRD" and "Yes, but leave out the milestone", for the ones it names. A PRD can continue in another change, which the kit can't know, so say that in the option.
   - **Both null and empty:** nothing to do, go to step 8.
   - **Yes** (or agreed), in this order, stopping at the first failure:
     0. **Mark** (when a PRD or a milestone is in it): `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" mark --dir . --change <folder>`, with `--leave-out prd` or `--leave-out milestone` for what the user left out. Run it also when they left out everything, so a later close doesn't ask again. Commit only the files it lists, if any: with the commit message it prints (it has no characters a shell acts on, so don't write your own from the title). Give `--marked` that same text without "Mark". Never mark one the user didn't say yes to.
     1. **Merge back** (when the question has it). In a worktree session, `ExitWorktree` with `keep` first (a worktree session can't run git in the main checkout). Then in the main checkout run `git merge --ff-only <from>`. If git refuses, name why and stop.
     2. **Push**: `git push <remote> <branch>:<target>` with the facts' `push.branch` and `push.target` (add `-u` when the target is new on the remote and has the same name). **Never** `--force`, never retry. If it fails, name the error and stop. The worktree stays (decision D2).
     3. **Remove the worktree**, from the main checkout: `node "${CLAUDE_PLUGIN_ROOT}/scripts/worktree.mjs" remove --dir . --path <path>`. It removes the worktree and its merged branch safely on Windows (long paths, `.next`, a linked `node_modules`) and never forces. If it refuses (an untracked or changed file, a locked file), name what it says and remove nothing more. Never fall back to `git worktree remove --force`, `rm -rf` or `git branch -D`. A branch that isn't merged is kept, so say so.
   - **No**: do none of the steps the question named. Steps in `agreed` still go ahead, unless the user takes them back (`take-back`). The summary lists the commands for later. When the change is archived and the question had the merge back or the worktree in it, also run `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" not-now --dir . --change <folder>` (the facts' `folder`), so `/kit:next` doesn't ask again.
8. **Summary**: run `close.mjs summary` from the folder you are in now (the main checkout after a merge back), with `--change <folder>` (the facts' `folder`, when there is one), `--roadmap`, `--docs`, `--marked`, `--merged` and `--removed` for what you did, and `--ci` when you pushed, and show it as printed. It reads the git state now, so it is the truth about what happened. Its "Left for you" names the skipped steps, open decisions and other uncommitted files once. Don't ask about them. Then offer `/kit:next`.
   - **"Was waiting for this"**: name those changes and their folders to the user, so they can tell those sessions to go on, or what each one still waits for. Change nothing in those folders.
   - **CI after a push** (spec: change-close "CI result after the push"): with `--ci` the summary reads the pushed commit's CI runs once (`gh run list --commit`). A red run comes first, as `CI FAILED on <commit>: <workflow>`, with its link: say it plainly before anything else, and offer to look at the failure. Never say the work is done while CI is red, and never re-run or retry CI yourself. When CI is still running, offer once to wait for it. On a yes, run the `gh run watch <id> --exit-status` command the line names in the background, then run `close.mjs ci` again and report the result the same way (red first). On a no, stop there. Right after a push GitHub may not have started the runs yet, so "no CI runs yet" is normal: offer once to read again with `close.mjs ci`. Cancelled or skipped runs give no result, which is not a failure. No `gh` or no GitHub remote: the line says why it wasn't checked.

## Where the push goes

What gets pushed is the branch the work ends up on: the base branch after a merge back, else the current branch. It goes to the remote branch the user names in the request, else `close.push_to` in `.claude/kit.json` (e.g. `{"close": {"push_to": "dev"}}`), else the pushed branch's upstream. The question always names both. With no remote, or no upstream and no named branch, nothing is pushed and the summary says why. When the merge back can't fast-forward, nothing is pushed, since the base doesn't have the work yet. To set a default for the project, add `close.push_to` to `.claude/kit.json` on the user's yes.

## Rules

- Nothing leaves the machine without a yes that named it, in the one question or in the OK before merge: no merge, push or worktree removal before it.
- Never `--force`, `-D`, `git add -A`, a rebase, or a merge that isn't `--ff-only`.
- Never push to a branch the question didn't name.
- Close never blocks on the flow. It recommends the skipped steps once and names what's left at the end, without nagging.
- Don't run tests here, and don't tag or make a release. A release to the live branch is its own choice. Never add it to the question.
