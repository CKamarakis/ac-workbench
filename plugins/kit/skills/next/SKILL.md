---
name: next
description: Suggest the next workflow step for this project (which skill or command to run, and why) from its OpenSpec state and the kit's lane map, or run several named steps in order ("verify then archive"). Use when the user asks what's next, what to do now, where they are, which skill to use, or for several workflow steps at once.
---

# Kit next

Tells the user the next step and the skill to use, with a one-line reason. The owners come from the kit's lane map, so the answer follows the registry and is never guessed.

It checks the project's PRDs (in the knowledge folder) before the OpenSpec state: a Ready PRD with no change, a PRD that changed since its change was planned, or an archived change whose PRD may be done or may continue in another change. It says nothing about notes: notes are read when you start an explore or a PRD.

## Steps

1. Run from the project folder:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/next.mjs" --dir .
   ```
2. Reply in a few lines:
   - **Next:** the `use` value as the command to run, plus the change name if there is one.
   - **Why:** the reason line.
   - `prd`: name the PRD file when the script prints it.
   - `then`, `next artifact`, the alternative for big or risky changes, other active changes, other Ready PRDs: mention them only when the script prints them.
   - `open` (decisions still open in the change), `later` (PRD open questions put off for later), `waiting` (a Ready PRD that waits until the active change is done), `archived` (decisions still open in archived changes) and `openspec` (the project still has OpenSpec 1.x skills: finish open changes, then re-sync with `/kit:start`): add each as a one-line reminder after the next step. They never replace the next step.
   - `WARNING` lines (an invalid PRD, a check git couldn't make): show them as is.
   - Phase `rebuild` (a generated page, the docs page or the reports page, has a merge conflict): say so, then on the user's yes run its build command (`node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs" build --dir .` or `report.mjs build`) and `git add` the page. Never edit the conflict in the page by hand.
   - Phase `finish` (a change was archived but isn't closed yet): tell the user it's archived, what's left, and what comes after (the `after` line). Then ask once: "Close it now?" On a yes, run the command on the `Next:` line yourself, so the user has no command to type. On a no, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" not-now --dir . --change <the name on that line>`, then run next again and give the step it prints (the `after` line is only a short preview). Never ask about that change again.
   - `close:` lines (the user said no to closing earlier, or another change is under way): show each as a one-line reminder and ask nothing about it.
   - `waits:` lines (this change waits for another one: not merged yet, merged now, or not found): show them as printed, after the next step. They never stop the user. When it says to bring main into this branch, offer to do it (`git merge <main branch>`), on a yes only.
   - `main:` lines (the roadmap changed on the main branch since this branch started, at most 3, or a hint that main may be out of date): show them as printed, after the next step. Never run `git fetch` yourself: the user decides.
   - `Track:` line (this session's track, agent-tracks): start the reply with "For <ID>:". Stay on that track: never offer another milestone's task or change as next.
   - `choose` with "milestones are active and this session has no track yet": ask once with **AskUserQuestion** which track this session is on (one option per milestone, plus Other), then run `node "${CLAUDE_PLUGIN_ROOT}/scripts/roadmap.mjs" track --dir . --set <ID>` and run next again. Never ask again in this worktree once it's set.
   - "has no open tasks left" on a track: say so, list the other tracks from `choose`, and ask the user what to pick (mark it done, add a task, or move this session to another track with `track --set`). Never move on by yourself.
   - "It's the last open task": say so in the reply, so the user can line up what comes after.
   - The user names another track ("you're on M21 now"): run `track --set <ID>` straight away, with no other question.
   - `choose` (several changes are active): ask which one with **AskUserQuestion** (one option per change), then run the script again with `--change <name>` and reply with that change's step.
   - `choose` with "explores are open": ask which explore (one option per record), then run again with `--explore <slug>`.
   - An explore step (`record:` line): `/openspec-explore` names the open questions to settle; `/kit:prd` means the record is ready to become a PRD.
   - A roadmap step ("Next on the roadmap: ..." or "... is done. Next: ..."): name it as given. When a milestone is done, offer `/kit:roadmap` to mark it done; never tick, finish or start a milestone yourself.
   - Notes never come up as a step: a note is input an explore reads.
   - Next is `/kit:capture` ("Nothing here yet", a new project): give both first steps the reason names, each with what it's for: `/kit:capture` to save ideas and notes, or `/openspec-explore` to explore an idea you already have, plus the count of items left for later if the reason has one.
   - Next is `/kit:status` ("Nothing open"): say nothing is in progress, give the count of items left for later if the reason has one, and say to run `/kit:status` to see what's next, or `/kit:roadmap` to change the order. Next works inside one item; picking the item is status's job.
3. Don't run the suggested step yourself. Offer to run it; the user decides. This includes `/kit:status`: never run it automatically.
   - **Never change a PRD's status here**, not even to Shipped. Offer `/kit:prd` for that; the user says yes there.
4. **Several steps asked at once** ("verify then archive", "propose it and check it's ready"): the user's request is the yes for those steps, in that order. Run them one skill at a time (e.g. `/kit:verify`, then `/openspec-archive-change`), finishing each before the next. Each skill keeps its own rules: when one asks the user, blocks (a failing verify, a denied archive) or reports a HARD item, stop there, say which step comes next, and wait. Never add a step the user didn't name, and never skip one.

## Notes

- "No OpenSpec here yet": suggest `/kit:start`.
- "no owner yet" for a phase: say so plainly, and that the kit registry decides owners (raise it as an issue at github.com/CKamarakis/ac-workbench/issues).
- If the script fails (e.g. OpenSpec missing), show the error and suggest `/kit:setup`.
