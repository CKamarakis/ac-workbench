# Verify: smooth-worktrees

result: pass
date: 2026-12-20
commit: c4c0fe8
type: none

## Tests

| Script | Required | Result |
|---|---|---|
| test | no | pass |

## Reviews

| Review | How | Note |
|---|---|---|
| security | ran | branch reviewed against origin/HEAD, no high or medium findings |
| code | ran | code-review main...HEAD, 11 findings |

## Safeguards

None chosen (no Safeguards section in design.md): verify as usual.

review against the spec: not chosen

## Scenarios

28 scenario(s): 28 with a test, 0 checked by hand, 0 without a test

| Scenario | Checked by |
|---|---|
| build-readiness: Long requirement and no edits | evals/ready/cases.yaml |
| change-close: Untracked file in the worktree | tests/kit/worktree.test.mjs |
| change-close: Worktree left for later | tests/kit/close.test.mjs |
| quality-gates: Archive named in a note | tests/kit/hooks.test.mjs |
| quality-gates: Search and heredoc | tests/kit/hooks.test.mjs |
| quality-gates: Archive through a shell | tests/kit/hooks.test.mjs |
| skill-routing: Worktree chosen | tests/kit/lanes.test.mjs |
| skill-routing: Removal refused | tests/kit/lanes.test.mjs |
| skill-routing: Worktree left after archive | tests/kit/next.test.mjs |
| skill-routing: Reminder shown once | tests/kit/next.test.mjs |
| skill-routing: Worktree of an active change | tests/kit/next.test.mjs |
| worktrees: New worktree for a change | tests/kit/worktree.test.mjs |
| worktrees: Project without package.json | tests/kit/worktree.test.mjs |
| worktrees: Same lockfile | tests/kit/worktree.test.mjs |
| worktrees: Lockfile changed | tests/kit/worktree.test.mjs |
| worktrees: Workspace or Prisma project | tests/kit/worktree.test.mjs |
| worktrees: No lockfile | tests/kit/worktree.test.mjs |
| worktrees: Env file already in the worktree | tests/kit/worktree.test.mjs |
| worktrees: Tracked env file | tests/kit/worktree.test.mjs |
| worktrees: Typegen fails | tests/kit/worktree.test.mjs |
| worktrees: Diff saved in the worktree | tests/kit/worktree.test.mjs |
| worktrees: Clean worktree with a linked node_modules | tests/kit/worktree.test.mjs |
| worktrees: Untracked file | tests/kit/worktree.test.mjs |
| worktrees: Session inside the worktree | tests/kit/worktree.test.mjs |
| worktrees: Leftover after git failed | tests/kit/worktree.test.mjs |
| worktrees: Folder that isn't a leftover | tests/kit/worktree.test.mjs |
| worktrees: Locked worktree | tests/kit/worktree.test.mjs |
| worktrees: Branch not merged | tests/kit/worktree.test.mjs |

## Docs sync

docs last updated: 2026-12-20 (3c663d8); code commits since: 0; no apply receipt  (date: 2026-12-20)

| Proposed | Written | Declined | Left out |
|---|---|---|---|
| 0 | 0 | 0 | 9 |

unplanned dependencies: none

## HARD (blocks archive)

None.

## ADVISORY (your call)

None.

## Overrides

None.

## Resolved

| Id | Item | Note | Date |
|---|---|---|---|
| C1 | code review (medium) - archive-gate.mjs dropHeredocs: a heredoc piped into a shell (cat <<EOF \| bash), fed to node or python, or a quoted <<x on an earlier line hid an archive | fixed in 914dad4 | 2026-12-20 |
| C2 | code review (medium) - archive-gate.mjs SCRIPT_FLAGS: powershell with a plain argument, npx -c, perl/ruby -e, watch, and a quoted runner path were not read as scripts | fixed in 914dad4 | 2026-12-20 |
| C3 | code review (medium) - worktree.mjs leftover: remove --change deleted any unlisted .claude/worktrees/<change> folder with no dirty check | fixed in 914dad4 | 2026-12-20 |
| C4 | code review (medium) - close SKILL.md: remove --path never reached the leftover case, which needs a change name | fixed in 914dad4 | 2026-12-20 |
| C5 | code review (low) - worktree.mjs remove: a locked worktree lost node_modules and .next before git refused, and the refusal didn't say what was deleted | fixed in 914dad4 | 2026-12-20 |
| C6 | code review (low) - worktree.mjs dependencies: with no lockfile (or bun) npm install wrote a new package-lock.json, so remove refused later | fixed in 914dad4 | 2026-12-20 |
| C8 | code review (low) - worktree.mjs dependencies: Prisma generate writes into the shared node_modules and changes the main checkout's client | fixed in 914dad4 | 2026-12-20 |
| C9 | code review (low) - worktree.mjs dependencies: a workspace project's per-package node_modules are missing with a root link | fixed in 914dad4 | 2026-12-20 |
| C10 | code review (low) - worktree.mjs add: run from inside a worktree, the new worktree was nested in it | fixed in 914dad4 | 2026-12-20 |
| C11 | code review (low) - archive-gate.mjs unquoted: a backslash-escaped quote outside quotes opened a fake quoted region | fixed in 914dad4 | 2026-12-20 |
| S1 | security review (low) - archive-gate.mjs: quoted text run by a program not in SCRIPT_FLAGS (npx -c, npm exec -c, watch, ssh, script -c) is not read, so an archive through one is not caught. Workflow guard, not a security boundary (unverified, from reading the code) | fixed in 914dad4 (npx/npm -c, watch, script -c, su -c added). ssh left out: it runs on another machine, not this project | 2026-12-20 |
| C7 | code review (low) - worktree.mjs dependencies: linking node_modules may break Turbopack in Next 16 (unverified, seen working in Acme) | fixed in c4c0fe8: link kept (worked in Acme), the skill says to replace it with an install when a Next.js build can't find a module | 2026-12-20 |

<!-- kit-verify-data {"change":"smooth-worktrees","date":"2026-12-20","commit":"c4c0fe8","code":"dcee4504adaa54d59333008e25208d6bfb1f0316","type":"none","tests":[{"script":"test","required":false,"result":"pass","seconds":176}],"items":[],"overrides":[],"reviews":{"security":{"how":"ran","note":"branch reviewed against origin/HEAD, no high or medium findings","date":"2026-12-20"},"code":{"how":"ran","note":"code-review main...HEAD, 11 findings","date":"2026-12-20"}},"scenarioCheck":[{"capability":"build-readiness","scenario":"Long requirement and no edits","name":"build-readiness: Long requirement and no edits","status":"recorded","test":"evals/ready/cases.yaml","note":""},{"capability":"change-close","scenario":"Untracked file in the worktree","name":"change-close: Untracked file in the worktree","status":"recorded","test":"tests/kit/worktree.test.mjs","note":""},{"capability":"change-close","scenario":"Worktree left for later","name":"change-close: Worktree left for later","status":"recorded","test":"tests/kit/close.test.mjs","note":""},{"capability":"quality-gates","scenario":"Archive named in a note","name":"quality-gates: Archive named in a note","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Search and heredoc","name":"quality-gates: Search and heredoc","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"quality-gates","scenario":"Archive through a shell","name":"quality-gates: Archive through a shell","status":"named","test":"tests/kit/hooks.test.mjs"},{"capability":"skill-routing","scenario":"Worktree chosen","name":"skill-routing: Worktree chosen","status":"named","test":"tests/kit/lanes.test.mjs"},{"capability":"skill-routing","scenario":"Removal refused","name":"skill-routing: Removal refused","status":"recorded","test":"tests/kit/lanes.test.mjs","note":""},{"capability":"skill-routing","scenario":"Worktree left after archive","name":"skill-routing: Worktree left after archive","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Reminder shown once","name":"skill-routing: Reminder shown once","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"skill-routing","scenario":"Worktree of an active change","name":"skill-routing: Worktree of an active change","status":"recorded","test":"tests/kit/next.test.mjs","note":""},{"capability":"worktrees","scenario":"New worktree for a change","name":"worktrees: New worktree for a change","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Project without package.json","name":"worktrees: Project without package.json","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Same lockfile","name":"worktrees: Same lockfile","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Lockfile changed","name":"worktrees: Lockfile changed","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Workspace or Prisma project","name":"worktrees: Workspace or Prisma project","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"No lockfile","name":"worktrees: No lockfile","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Env file already in the worktree","name":"worktrees: Env file already in the worktree","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Tracked env file","name":"worktrees: Tracked env file","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Typegen fails","name":"worktrees: Typegen fails","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Diff saved in the worktree","name":"worktrees: Diff saved in the worktree","status":"recorded","test":"tests/kit/worktree.test.mjs","note":""},{"capability":"worktrees","scenario":"Clean worktree with a linked node_modules","name":"worktrees: Clean worktree with a linked node_modules","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Untracked file","name":"worktrees: Untracked file","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Session inside the worktree","name":"worktrees: Session inside the worktree","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Leftover after git failed","name":"worktrees: Leftover after git failed","status":"recorded","test":"tests/kit/worktree.test.mjs","note":""},{"capability":"worktrees","scenario":"Folder that isn't a leftover","name":"worktrees: Folder that isn't a leftover","status":"recorded","test":"tests/kit/worktree.test.mjs","note":""},{"capability":"worktrees","scenario":"Locked worktree","name":"worktrees: Locked worktree","status":"named","test":"tests/kit/worktree.test.mjs"},{"capability":"worktrees","scenario":"Branch not merged","name":"worktrees: Branch not merged","status":"named","test":"tests/kit/worktree.test.mjs"}],"webUi":false,"result":"pass","scenarios":{"worktrees: Diff saved in the worktree":{"test":"tests/kit/worktree.test.mjs","date":"2026-12-20"},"worktrees: Leftover after git failed":{"test":"tests/kit/worktree.test.mjs","date":"2026-12-20"},"change-close: Untracked file in the worktree":{"test":"tests/kit/worktree.test.mjs","date":"2026-12-20"},"change-close: Worktree left for later":{"test":"tests/kit/close.test.mjs","date":"2026-12-20"},"skill-routing: Worktree left after archive":{"test":"tests/kit/next.test.mjs","date":"2026-12-20"},"skill-routing: Reminder shown once":{"test":"tests/kit/next.test.mjs","date":"2026-12-20"},"skill-routing: Worktree of an active change":{"test":"tests/kit/next.test.mjs","date":"2026-12-20"},"skill-routing: Removal refused":{"test":"tests/kit/lanes.test.mjs","date":"2026-12-20"},"build-readiness: Long requirement and no edits":{"test":"evals/ready/cases.yaml","date":"2026-12-20"},"worktrees: Folder that isn't a leftover":{"test":"tests/kit/worktree.test.mjs","date":"2026-12-20"}},"docsSync":{"date":"2026-12-20","docsUpdated":{"commit":"3c663d8","date":"2026-12-20"},"codeCommitsSince":0,"receipt":false,"proposed":0,"written":0,"declined":0,"leftOut":9,"unplanned":[]},"resolved":[{"item":"C1","what":"code review (medium)","detail":"archive-gate.mjs dropHeredocs: a heredoc piped into a shell (cat <<EOF | bash), fed to node or python, or a quoted <<x on an earlier line hid an archive","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C2","what":"code review (medium)","detail":"archive-gate.mjs SCRIPT_FLAGS: powershell with a plain argument, npx -c, perl/ruby -e, watch, and a quoted runner path were not read as scripts","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C3","what":"code review (medium)","detail":"worktree.mjs leftover: remove --change deleted any unlisted .claude/worktrees/<change> folder with no dirty check","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C4","what":"code review (medium)","detail":"close SKILL.md: remove --path never reached the leftover case, which needs a change name","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C5","what":"code review (low)","detail":"worktree.mjs remove: a locked worktree lost node_modules and .next before git refused, and the refusal didn't say what was deleted","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C6","what":"code review (low)","detail":"worktree.mjs dependencies: with no lockfile (or bun) npm install wrote a new package-lock.json, so remove refused later","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C8","what":"code review (low)","detail":"worktree.mjs dependencies: Prisma generate writes into the shared node_modules and changes the main checkout's client","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C9","what":"code review (low)","detail":"worktree.mjs dependencies: a workspace project's per-package node_modules are missing with a root link","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C10","what":"code review (low)","detail":"worktree.mjs add: run from inside a worktree, the new worktree was nested in it","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"C11","what":"code review (low)","detail":"archive-gate.mjs unquoted: a backslash-escaped quote outside quotes opened a fake quoted region","note":"fixed in 914dad4","date":"2026-12-20"},{"item":"S1","what":"security review (low)","detail":"archive-gate.mjs: quoted text run by a program not in SCRIPT_FLAGS (npx -c, npm exec -c, watch, ssh, script -c) is not read, so an archive through one is not caught. Workflow guard, not a security boundary (unverified, from reading the code)","note":"fixed in 914dad4 (npx/npm -c, watch, script -c, su -c added). ssh left out: it runs on another machine, not this project","date":"2026-12-20"},{"item":"C7","what":"code review (low)","detail":"worktree.mjs dependencies: linking node_modules may break Turbopack in Next 16 (unverified, seen working in Acme)","note":"fixed in c4c0fe8: link kept (worked in Acme), the skill says to replace it with an install when a Next.js build can't find a module","date":"2026-12-20"}]} -->
