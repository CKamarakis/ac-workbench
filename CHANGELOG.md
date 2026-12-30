# Changelog

What changed in the `kit` plugin, newest first. Versions follow `plugin.json`. The public history restarts at 0.21.0: earlier commits are kept privately, so the entries below are the record.

## 2.9.0 (2026-12-30)
**In short:** when one test script fails, only that one runs again. One yes finishes a change. And sessions that build side by side can see each other.

- **One question at the end.** `/kit:close` now also asks about the PRD and the milestone this change finishes, in the same question as the merge, the push and the worktree. You can leave either out, and close won't ask about it again for that change. Without a PRD or roadmap, nothing changes.
- **Your OK before merge counts.** On high-risk changes that question now names the archive, merge, push and cleanup too. Say yes there and close goes on without asking again. It asks again if the code changed or isn't committed yet, and about any step the OK didn't name. You can take the OK back at any time before close.
- **A release is never included.** Going live stays a choice you make on its own.
- **See the other builds.** `/kit:status` lists what is being built in the project's other worktrees on this computer: the change, its folder, the tasks done and who is running tests. With one session, nothing changes.
- **Say what a change waits for.** Add `Waits for: <change>` to a proposal, or let Claude offer it. `/kit:next` and `/kit:status` say whether that change is merged yet, and `/kit:close` names the changes that were waiting for yours, and what they still wait for.
- **Two test runs at once.** `/kit:verify` tells you when another verify run is going in the project, and offers to wait for it. A run that crashed never holds you up. Tests you start by hand aren't seen.
- **Re-sync for the offer.** Run `/kit:start` in each project, so Claude knows to offer the `Waits for` line while planning. The rest comes with the update.

- **Only the failed script runs again.** On the same code, scripts that passed keep their result. The ones that failed, ran out of time or never ran are run again, optional ones included. Before, one failure repeated everything. Changed code still runs everything, and so does `--fresh`.
- **Flaky tests stay visible.** A script that failed first and passed on a repeat says so in the report until the code changes.
- **Fixed something outside the code?** The kit can't see a new `.env` value or a reinstall, so add `--fresh` then.

## 2.8.1 (2026-12-28)
**In short:** long but safe changes cost fewer tokens to build.

- **Fewer spec reviews during a build.** `/kit:ready` suggests a spec review after each task group only when a change is rated high for reach, undo or safety. Before, any change with 5 or more task groups got it too. You can still ask for it on any change, and `/kit:verify` still reviews medium and high risk changes against their spec.

## 2.8.0 (2026-12-27)
**In short:** when a change is archived, Claude asks whether to close it, so you no longer have to remember it.

- **Asked right after the archive.** Once a change is archived, Claude tells you so and asks "Close it now?". On a yes it runs `/kit:close` itself. The kit looks at what really moved, so the question never comes after an archive that failed. When you archive by hand in your own terminal, `/kit:next` asks instead.
- **Tidy first, then the roadmap.** When the last archived change still has files to commit, a branch to merge back or a worktree to remove, `/kit:next` offers to close it first and says what comes after. While you work on another change, it's only a one-line reminder. Work that only waits to be pushed doesn't count. A worktree whose branch waits on a pull request does.
- **A no is a no.** Say no once and nobody asks about that change again, also when you say no inside close. `/kit:next` keeps one small line about it until it's closed.
- **`/kit:status` shows what you forgot.** One line when the last archived change isn't closed yet, and nothing otherwise.
- **`/kit:next` and `/kit:status` are much faster** in projects with many archived changes. They ask git once instead of once per change.
- **Re-sync to get all of it.** The question, next and status come with the update. Run `/kit:start` in each project to also refresh the rule in its `CLAUDE.md`.

## 2.7.0 (2026-12-24)
**In short:** several people can work on one project at the same time. The kit's own files no longer clash when branches are merged, and you hear when the plan changed on main.

- **No more clashes in the kit's files.** Each new loose end and each new drift entry is now its own file, in `knowledge/loose-ends/` and `knowledge/roadmaps/drift/`. A new milestone keeps its place in its own file (`after:` or `before:`), so adding one no longer edits the shared order list. Two people working on separate branches no longer edit the same lines.
- **Your old files stay.** `loose-ends.md` and `drift-log.md` are still read, together with the new files, and never written again. When you change an old loose end, it moves to a file of its own.
- **When two people took the same number.** If a merge leaves two loose ends or two milestones with one ID (two L56, or two M32), the kit names both and asks once. On a yes, the one that reached main later gets the next free number, with a note saying what it was. This holds whether you merge pull requests on GitHub or merge main into your branch before pushing. With three or more, each run renumbers the next one, in the order they reached main.
- **A heads-up when the plan changed on main.** On a branch, `/kit:next` and `/kit:status` show up to three lines on what changed in the roadmap on main since you branched: a milestone moved, added or changed, or a new drift entry. Your own track comes first. When main lives on GitHub and wasn't fetched for a day, one more line suggests `git fetch`. The kit never fetches by itself.
- **Generated pages rebuild instead of merging.** When the docs page or the reports page has a merge conflict, `/kit:next` says to rebuild it and mark it resolved, instead of fixing the conflict by hand.
- **Solo projects look the same.** On a project with one person, every list, report and suggestion shows the same as before.
- **Update together.** Everyone on a team should move to 2.7.0 at the same time. An older kit doesn't read the new folders, so items added there are invisible to it, and a loose end it adds to the old file can take a number that's already used. To go back to an older kit, first move any new loose ends and drift entries back by hand, or they won't show.

## 2.6.4 (2026-12-23)
**In short:** a quick fix made off your session's track is recorded in the same commit as the fix.

- **The note travels with the fix.** When you ask an agent for a fix outside its track, it adds one line to that track's milestone file. Now that line goes in the same commit as the fix, so merging the branch never leaves it behind. Found in a trial on a test app with three agents on three tracks, where everything else worked as planned.

## 2.6.3 (2026-12-23)
**In short:** files a project writes after verify, such as eval results, no longer force a whole new verify run.

- **Your own non-code files, left out of the archive check.** After `/kit:verify` passes, the archive is blocked if code changed since. Some projects write records that aren't code, such as eval results, and that used to mean running all the tests again. List those paths in `.claude/kit.json`, for example `"verify": { "not_code": ["evals/*/runs"] }`, and the check leaves them out. An entry that could reach outside the project is ignored, and verify names it.

## 2.6.2 (2026-12-23)
**In short:** fewer false duplicates when the design system looks for near-copies, and the component page installs the Storybook version the kit tested.

- **Fewer false near-copies.** Two components no longer count as possible copies just because both open and close like a popup (`open`, `onOpenChange`) or take the positioning options every popup takes. On a test app this removed 3 of 15 suggested groups, all of them false.
- **The tested Storybook, not the newest.** The component page now installs the Storybook version the kit tested (11.0.7), with your project's package manager. When the kit tests a newer one, new setups get it.
- **When Windows blocks a file.** If Windows security (Smart App Control) refuses a file during the setup, the kit says so, names the file and offers to undo the setup or try again later. It never suggests turning that protection off.

## 2.6.1 (2026-12-23)
**In short:** the design system keeps working with Impeccable 4.13.20, also after it shortens DESIGN.md.

- **A shortened DESIGN.md no longer hides your components.** Impeccable can compact a long DESIGN.md into a short summary and move the full text to `.impeccable/design-full.md`. Before, the kit then saw none of your components, so reuse first offered to start over and the design check passed with nothing to check. Now the kit reads and edits the full text wherever it is, and says when the summary won't list a new component yet.
- **The component page keeps its descriptions** after a compaction. It reads them from the full text too.
- **Impeccable's companion file stays current.** Impeccable keeps a fingerprint of DESIGN.md in `.impeccable/design.json`, so every kit edit made its doctor report the file as out of date. After the kit edits DESIGN.md, it now offers once to refresh that file with `/impeccable document`. The kit never marks it current on its own.
- **Doctor's "DESIGN.md is large" note is explained.** The kit's component list makes the file long on purpose, Impeccable already hands agents a short version, and compacting is optional. The kit never compacts it and never turns Impeccable's notes off.
- Impeccable is now tested with 4.13.20. Its usage-data switch is `impeccable telemetry off`.

## 2.6.0 (2026-12-21)
**In short:** web apps can get a component page, a site that shows every component in DESIGN.md live, and new components get added to the design system as you build.

- **A page with all your components.** `/kit:design-system` offers it once, for Next.js apps. On a yes it sets up Storybook and writes one docs page per DESIGN.md component, with a live example of each variant. Nothing is installed without your yes.
  - The description on each page is read from DESIGN.md when the page is built, so it's never written twice. A renamed heading shows a note and the page still builds.
  - The page uses your app's fonts and its light and dark themes. A font check fails when the text or the headings show another font.
  - Components that call the server (Next.js server actions) still show on the page. Their actions just don't run there.
  - Story tests run with their own `npm run test:stories`, kept out of your normal tests, so a broken story never blocks your work.
  - Storybook sends its makers anonymous usage data by default. [What the kit can do on your computer](docs/permissions.md) says how to turn it off.
  - Accessibility problems show as warnings, never failures. Each one names the element and what's wrong, such as a contrast ratio.
  - On a phone width, use the page's viewport toolbar or the browser's developer tools. `npm run build-storybook` makes a static site you can host where you like.
  - It asks you to commit first, lists every file it changed, and on a failure stops and offers to undo.
  - A second run adds stories only for new DESIGN.md entries and never rewrites one you edited.
- **New components get registered.** `/kit:ready` names the new components a change will add and asks: register it in DESIGN.md, or keep it local to one screen. While building, a registered one gets its entry and story in the same change.
- **`/kit:verify` catches the rest.** It lists every component the change added or changed. It asks about any new one, notes an entry that doesn't show a new option, and lists DESIGN.md entries with no story. When you have the component page, it runs the story tests. All of this is advice and never blocks the archive.
- Components you keep local are listed under "Local on purpose" in DESIGN.md, so you're not asked again.

## 2.5.2 (2026-12-20)
- **The security review is asked for in more risky changes.** Since 2.5.0, `/kit:verify` runs it only when a change looks risky, and that check read file names only. Now it also counts:
  - files about payments (`payment`, `billing`, `stripe`, `checkout`, `webhook`), browser security (`cookie`, `cors`, `csrf`, `jwt`, `crypto`, `security`) and admin pages
  - CI and deploy files: `.github/workflows/`, `Dockerfile` and `docker-compose` files
  - a new package in any `package.json`. A version bump or a new script doesn't count.
  - risky code in the lines a change adds, in any code file: `child_process`, `execSync(`, `eval(`, `new Function(`, `innerHTML`, `dangerouslySetInnerHTML`, `document.write(` and similar. Removed lines, tests and Markdown don't count.
- The report says which of these made the review needed. When none did, it says "not needed: no risky files, no new packages, no risky code".
- The check doesn't miss changes quietly. It works whatever your git settings, with file names in other alphabets, for a project in a subfolder of its repo and on large changes. When it can't read the changes, it says so and asks for the review.

## 2.5.1 (2026-12-20)
- **The tool list is up to date.** The kit's own entry now says it was tested at 2.5.1 (it still said 2.1.0), and OpenSpec's entry says Superpowers was dropped in 2.5.0 instead of calling its planning skills skipped. Nothing in the workflow changes.

## 2.5.0 (2026-12-20)
**In short:** verify is faster and catches more (one test run per round, type, browser and build checks, CI after the push), and worktrees set themselves up.

- **`/kit:verify` runs the tests once per round.** The report is written as soon as the tests start, marked "tests running". Reviews, findings, the docs sync and your OK can be recorded while the tests run, and nothing is wiped when they end. A report left "running" never passes.
- **Same code, same results.** A second run on the code of the last passing run reuses its test results. Add `--fresh` to run them again. The docs sync no longer needs a new run.
- **More checks for web apps.** The type check and browser tests run when the project has the script, and a failure blocks the archive. Lint runs the same way, as advice. A build is offered once when a change adds a dependency or touches config files or pages, and a failed build blocks.
- **`/kit:close` reads CI after the push.** It shows the CI result of the pushed commit through `gh`, puts a red run first and offers to wait while it runs.
- **The security review runs only when it matters:** login, permissions, stored data, uploads, the API, env files, or a change rated safety high. Otherwise the report says "not needed" and why.
- **"Fix all" means all.** The open findings are listed by id, and each one is fixed or kept with a reason before verify runs again.
- **Bug fixes start with a test** that fails on the old code, or a line on why a test isn't practical (a routing rule).
- **Spec review after each task group.** A new safeguard in `/kit:ready`, suggested at high risk or with 5 or more task groups. It replaces the `subagents` safeguard and the Superpowers wiring, which are removed. A design that already chose `subagents` still reads and verifies. Superpowers is marked dropped in the registry (see `evals/trials/superpowers-review-2026-12-19.md`).
- **New: `/kit:worktree`, so a worktree is ready to build in.** One command sets it up: it links `node_modules` when the lockfile matches (or installs), copies the `.env` files the worktree lacks and runs `next typegen` in a Next.js project.
- **Safe worktree removal on Windows.** It unlinks `node_modules` without following it, deletes `.next` with retries for long paths, then removes the worktree and its branch. Never forced. `/kit:close` uses it.
- **The review diff is saved in `.kit-tmp/`** in the worktree, a folder that ignores itself, so worktree isolation no longer refuses it.
- **The archive gate ignores quoted text** unless it is handed to a shell (`bash -c`, `pwsh -Command`, `cmd /c`, `eval`, a heredoc). A note that names `openspec archive` no longer blocks.
- **`/kit:ready` runs `openspec validate --strict` every time** and splits a requirement that is too long, so it's caught before the archive.
- **Run `/kit:start` in each project** to get the new workflow rules: test first for bug fixes, fix all means all, spec review per task group, and `/kit:worktree` for builds in a worktree.

## 2.4.0 (2026-12-19)
**In short:** a design system for web apps (`/kit:design-system`, reuse first in `/kit:ready`, a design check in `/kit:verify`), and `/kit:health`, a check-up of the whole project.

- **New: `/kit:design-system`, so a web app stops building the same thing twice.** One first run per project:
  - It writes DESIGN.md with Impeccable, or merges into the one you have, and gives each reusable component a short entry with its file.
  - It finds near-copies from the code (shared props, their own arrow-key handling), not from names. The agent judges them first, then shows you at most 10 groups in one message. You answer each one: same thing, variant or different.
  - Merges go to loose ends, one per group, to build later as their own change. "Different" goes to a last DESIGN.md section, "Kept apart on purpose", so they're never asked again.
  - It asks before each tidy-up move, and it never changes app code.
- **Reuse first in `/kit:ready`.** For a change that touches a web app's screens, ready looks up what already fits (Impeccable's `design-lookup`) and asks use, extend or build new with the other decisions. The answers go in the change's design, under Reuse. With no usable DESIGN.md, it offers the first run once. A component that's due to be merged into another is never suggested as it is: ready names the merge and suggests the one it merges into.
- **Design check in `/kit:verify`.** When the UI review runs, it also lists near-copies the change made and DESIGN.md entries whose file is gone. It never blocks. When you drop the UI review, the report says the design check didn't run either.
- **Vue and Svelte apps** get a component list too: each `.vue` or `.svelte` file is one component, with props from `defineProps`, `$props()` or `export let`. SvelteKit's `+page` files are left out like Next.js route files.
- **`/kit:verify` no longer counts an unrelated test as covering a scenario.** A bare scenario name like "Keyboard" now counts only in a test the change touched. Anywhere else the full "capability: scenario" form is needed, or the scenario is listed as unclear.
- **`/kit:verify` knows when `/security-review` can run.** It needs `origin/HEAD`, so in a project with no remote, verify says so and reviews the change's diff itself.
- Tried and left out: jscpd (it finds pasted code, and missed every rebuilt near-copy on a real app), `@shadcn/lint` (too noisy as it comes) and most of Google's DESIGN.md linter (only its broken file references are used, when it's installed).
- **`/kit:health`: one page on the condition of the whole project.** It writes `knowledge/health/<date>.md` with:
  - **Warning lights:** tests, smoke test, dependency audit, secrets hook, verify reports on finished changes, and a size limit and test time budget when you set them. A light without a limit says "not set", never fail. Tests are reused from your last `/kit:verify` when the code hasn't changed since.
  - **Trends from git:** how much the code and the instructions Claude reads every session grew since your last release, changes that "came back" (a quarter or more of their lines rewritten within 30 days), and requirements rewritten by 3 or more changes. Commit messages are never read.
  - **The 5 hotspots** (changed most in 90 days, times size), marked "time to refactor" when one came back and a planned change is about to touch it again.
  - **An AI review of the hotspots,** only after you see its token estimate and say yes. Every bug it claims is checked in the code before it reaches the page. Findings are marked new, still open or resolved on the next check.
  - **What changed since the last page,** and a short "What's next" list you can add to your loose ends.
- Pages stay on your computer by default (`.gitignore`). `"health": {"pages": "commit"}` in `.claude/kit.json` commits them. The other settings are `audit`, `max_lines`, `test_budget_seconds` and `came_back`.
- `npm audit` is the one step that goes online. `"health": {"audit": false}` turns it off.
- `/kit:next` says when the last health check is more than 30 days old, and the routing block offers one before you tag a release.
- `/kit:verify` now records how long each test script took.
- Some ideas (quick wins, "looks bad but is fine", and marking findings resolved) come from tech-debt-skill (MIT).
- **Fixes found by the first health check's AI review** (both review runs found each one, and each was checked in the code):
  - **Re-running `/kit:start` no longer deletes your saved settings.** It rebuilt `.claude/kit.json` from its own fields only, so a yes dropped `reports`, `close` and `health`. Settings it doesn't own are kept now. A `kit.json` with a BOM is read, and one that isn't valid JSON is shown as a change to confirm, never overwritten without asking.
  - **`git mv` of a change into the archive is checked by the archive gate,** like `mv` and `Move-Item`. Before, it went through without a verify report.
  - **`/kit:verify` on main sees the files you committed.** On main the branch point is the last commit, so only uncommitted files were checked for tests and browser hints. It now starts from the change's first commit there.
  - **The docs page and the reports page follow your knowledge folder.** With `knowledge_dir` set, `/kit:docs` wrote a second `knowledge/` folder and `/kit:start` kept saying the page was missing. The pages, notes, foundation cards, the reports `.gitignore` line, `/kit:next` and `/kit:close` all use the setting now.
  - **Moving a PRD never leaves its folder behind.** When the folder next to it held no valid part, the PRD moved alone. Now it stops and names the files, as it does for a folder with mixed files.
  - `/kit:close` counts the health pages' `.gitignore` lines as the kit's own, like the reports lines.
- **Smaller fixes from the same review:**
  - **The archive gate tells you when it couldn't check a command.** Before, an error inside the gate let an archive through without a word.
  - **One changed test file no longer hides every "no test" hint in `/kit:verify`.** A changed test now covers only the files it names.
  - **The private-words check reads inside other binary files,** such as `.pdf`, `.docx` and `.gif`. It still can't see a word that a PDF splits into pieces.
  - **Moving a PRD with parts is all or nothing.** If the PRD itself can't move (a locked file on Windows), its parts folder is moved back.
  - **The docs page reads PRD and card frontmatter with the same parser as `prd-check`,** so the two never disagree.
  - **`/kit:next` reads all PRD dates with three git calls,** not two per PRD.
  - **Editing a PRD keeps its line endings.** A CRLF file stays CRLF, so one change doesn't rewrite every line in the diff.
  - **Every kit script finds git the same way,** also on Windows when git isn't on the agent's PATH.
  - **OpenSpec and npm output is read the same way everywhere,** past a banner line before the JSON and a notice after it.

## 2.3.3 (2026-12-19)
- **Verify on a change you haven't committed yet** no longer runs `/security-review` for nothing. That review only reads committed changes, so it saw an empty diff. `/kit:verify` now reviews uncommitted code itself and notes why in the report. When part of the change is committed, it runs `/security-review` for that part and reviews the rest by hand.

## 2.3.2 (2026-12-19)
- **A milestone that is active again loses its old resume note.** Setting a paused milestone back to active, or switching to it at a checkpoint, removes the "Resume:" line under its Notes, so the report and `/kit:status` no longer show where it stopped last time. The command prints the note one last time, and `/kit:roadmap` shows it when you start. Pausing keeps the note, and a "Resume:" line anywhere else in the file stays (change `roadmap-clear-resume`).
- **Docs for one feature.** `docs.mjs scan --spec <prefix>` checks only the specs whose path starts with the prefix, so `--spec canvas` covers `canvas/stickies` and `canvas-board`. It leaves out the tools inventory, and a prefix that matches nothing says which specs there are.
- **A stray Why entry is now a build warning.** When a Why entry in a feature note names a requirement the spec no longer has, `docs.mjs build` says so, instead of only showing it on the page.
- `/kit:docs` now says how to fill the tools inventory: each line only from a source, a line the sources don't give is left out, and a "for:" line guessed from the package name is marked unverified.
- A test now covers the status scenario "Change with every task done".

## 2.3.1 (2026-12-18)
- **The archive gate's check for code changed after verify works on uncommitted code.** In 2.2.1 it compared the report's commit with your files, so code verified before you committed it, which is the usual flow, was blocked, and re-running verify didn't help. It also blocked after merging main in, in a kit project inside a subfolder, and missed new files. Now verify saves a fingerprint of the code itself, and the gate checks that. Committing the verified code changes nothing, new files count, and only the project's own folder is looked at, without `openspec/`, the knowledge folder, `.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md` and `DESIGN.md`. It doesn't see edits to git-ignored files such as `.env`, or inside a submodule. Reports made before 2.3.1 have no fingerprint and pass, as before 2.2.1.
- **A value in a verify report can't reach git as an option.** The report is a file in the repository, so a crafted value such as `--output=<file>` could have made git write a file. Only an object id is used now.
- The quality-gates spec now describes the check (change `archive-gate-code-after-verify`).
- **An explore that became a PRD is no longer a track.** Setting it now says which PRD it moved into, so you can pick that PRD's milestone instead. A session that remembered it moves on to its branch's milestone.
- The routing rule now points to `/kit:roadmap` to show or set a session's track, instead of a script name agents couldn't find in your project.
- Both found by the verify of 2.3.0.

## 2.3.0 (2026-12-18)
**In short:** several agents can work on one roadmap at once, each on its own track.

- **Several agents, one roadmap.** Each session now works on a track: a milestone, or an explore. `/kit:next` answers for that track ("For M21: next is T3 ..."), says when the last task is left, and asks you what to pick when the track is out of tasks. It no longer sends every agent to the same milestone.
  - A session finds its track by itself from the branch it's on (a milestone's `branches` or `changes` link). Otherwise, when two or more milestones are active, it asks you once and remembers the answer for that worktree. The answer is kept inside `.git`, so it's never committed.
  - Say "you're on M22 now" to switch. `/kit:roadmap` can show, set or clear it (`roadmap.mjs track`).
  - `/kit:status` shows the session's track and lists it first in Now.
  - With one active milestone, nothing changes.
- **Your word wins.** A quick fix off the track goes ahead without stopping for a drift entry. The agent adds one dated line to the track's milestone file afterwards (`roadmap.mjs note`). The drift log is now only for changes to the roadmap itself.
- **Fewer merge clashes between worktrees.** Each milestone can hold its own Now line (`roadmap.mjs now --id`), which the report shows under Now. The drift log merges with git's `merge=union`, so two branches that each add a row keep both.
- Projects get the new routing rule on `/kit:start` re-sync.

## 2.2.1 (2026-12-18)
- **`/kit:next` names the right problem when OpenSpec can't run.** A project with an `openspec/` folder whose `openspec` program is missing or fails now gets "install or repair it with `/kit:setup`", not "set the project up first".
- **`/kit:verify` keeps everything it saved.** A re-run now starts from the saved report, so a recorded detail it doesn't work out itself can't be wiped.
- A review of those fixes found two more, also fixed: when OpenSpec is installed but its answer can't be read, `/kit:next` says so and points to `openspec list` instead of reinstalling, and safeguards removed from a change's design no longer linger in its verify report.
- **The archive gate now notices code changed after `/kit:verify`.** It compares the commit the report was made at with the code, and blocks the archive when files outside `openspec/` and `knowledge/` changed since (committed or not), naming them. Re-run `/kit:verify` and archive. Edits to the plan, notes and the report itself don't count. A report with no commit, or one git no longer knows, still passes as before.
- **A BOM no longer hides a note's or PRD's frontmatter.** Some Windows editors add this invisible mark at the start of a file. The kit's readers now skip it.
- These last two were found by a trial of tech-debt-skill on this repository (`evals/trials/health-check-reuse.md`).
- The first two were found by the kit's first health check of its own code (`knowledge/health/2026-12-18-ac-workbench.md`).

## 2.2.0 (2026-12-18)
**In short:** see it before and after the build (mockups while planning, a visual check of the changed screens, pictures on the docs page), and a fresh challenge for your PRD.

- **Pictures on the docs page.** Each feature page shows "How it looks": the pictures kept by the newest change that touched it, each opening full size, with links to the pictures of older changes. A change's pictures show on every feature it touched. A change that touched no spec lists its pictures under "Other archived changes". The page links to the files, so it stays small. A feature with no pictures looks as before.
- **Mockups while planning.** While exploring, writing a PRD or planning a change, Claude offers a rough page when a layout is hard to picture, or makes one when you ask ("show me how it would look"). It opens on your computer and lives inside `.git`, so nothing is left in the repository. What you decide goes into the plan in words. Projects get it on `/kit:start` re-sync.
- **Visual check (web apps).** At the start of `/openspec-apply-change`, when the change has screens or it's unclear, the kit asks once whether to run a visual check when the build is done. Changes without screens, and projects that aren't web apps, get no question. A new `/kit:visual-check` opens each changed screen with the Playwright CLI at desktop (1280×800) and phone (390×844) width and takes a picture of each. Say "check how it looks" to run it at any time.
  - Claude fixes only clear layout mistakes (overlap, a broken layout, cut-off text), at most twice per screen, and takes the picture again. It asks you about matters of taste. A screen that doesn't match the spec is reported, never changed.
  - The results open on one local page: each screen at both widths with a caption, what was fixed and what doesn't match. Working pictures live in the change's `visual/` folder, which the kit's `.gitignore` block now leaves out (re-sync with `/kit:start` to add the line).
  - **Pictures kept with a change.** `/kit:close` keeps up to 3 final pictures, or none, in the archived change's `pictures/` folder, committed with the close. In a public repository, or when the kit can't tell, it warns you first that they will be public once pushed.
  - At most 5 screens per check, then it asks: one check on a mid-size change took about 217k tokens and 24 minutes in the trial. Desktop pictures are 1280×800 JPEG (up to about 126 KB on busy pages).
  - The keep choice is asked once, at the end of the check: Claude picks, ask at close, or keep none. Claude's pick comes with a reason for each picture, at the top of the results page, and every picture opens full size.
  - The browser login, here and in the `/kit:verify` browser check, now hides the password: the Playwright CLI prints the value it types, so that output is thrown away.
  - `/kit:close` run from the main checkout without a change name now picks a change archived in its worktree, not an older one.
  - New script `visual.mjs` (`start`, `offer`, `page`, `recommend`, `list`, `keep-mode`, `keep`, `visibility`).
- **Challenge my PRD.** Before a PRD is marked Ready, `/kit:prd` offers a fresh review, once, and says it uses extra tokens. A new read-only agent, `prd-reviewer`, reads only the PRD, its parent for a part, and its notes. It has not seen your chat. It looks for holes from seven angles (value, users, scope, feasibility, missing cases, safety and privacy, and the case for not building it) and returns at most five findings, each with the question that would close it. Say "challenge this PRD" to get one at any time.
  - You pick which findings to keep. Kept ones go into Open questions, and the rest aren't written anywhere in the PRD.
  - If the review fails, the kit says so and offers one retry. It never passes off a failed review as a clean one, and Ready is still possible.
  - Before the first answer that changes a main section, the kit saves the PRD as it was to `knowledge/archive/prds/<name>-before-review-<date>.md`, with every finding marked kept or dropped (`knowledge.mjs prd-snapshot`).
- **Evidence check.** After a draft, and after a change to Problem, Users or Goals, `/kit:prd` rates the problem, the users and the evidence as ok or weak, with a reason. Your own first-hand experience counts as evidence. For a weak one you can answer it now, keep it as an open question, or go on.
- **Gaps in `prd-check`.** It now prints a `GAP` line for a main section that is missing, empty or still holds the template's help text. Only for Draft, Review and Ready PRDs. Gaps are advice: the PRD stays valid, the exit code doesn't change, and `list`, `/kit:next` and `/kit:status` don't show them.

## 2.1.2 (2026-12-16)
- **Dates follow your clock.** The kit used to stamp dates in UTC, so anything done in the hour or two after midnight (east of UTC) got yesterday's date. Drift entries, decisions, verify reports, tool reviews, safeguards and docs dates now use your computer's own date.
- **Tested with OpenSpec 2.4.1** (2.1 or newer still works), Playwright CLI 0.1.26 and Git for Windows 2.56.1.
- **README:** a new page, [what the kit can do on your computer](docs/permissions.md), and when it asks you first. The README no longer says the kit adds a gitleaks check before each commit. It installs gitleaks, and you can add that check yourself.

## 2.1.1 (2026-12-15)
- **Reports stay local by default.** The first report you keep no longer asks where it goes. It stays on your machine (gitignored, shown on a local page, with no Reports tab on the committed docs page), and the kit says how to commit reports with the project instead: `report.mjs reports --set commit`. You can switch back and forth at any time.

## 2.1.0 (2026-12-01)
**In short:** a report for each change, a Reports tab on the docs page, and `/kit:close` to finish a piece of work in one go.

- **`/kit:report [short|detailed] [<change>]`.** A report of one change, drafted in the chat first: what was built, why, one or two things you should know, what's still open and how it was checked. Detailed mode adds the decisions (picked, instead of, downside), what differed from the plan, the review findings and the loose ends. Nothing is written until you say keep, which saves `report.md` in the change folder and rebuilds the page. A report is never required, and "just archive" works as before.
- **Verified work only.** An active change gets a report once its verify passes or is overridden. Archived changes always get one, and an older change missing `decisions.md` or `verify.md` gets a thinner report that says so.
- **Facts by script.** `report.mjs facts` counts the requirements added, changed, removed and renamed, and collects the verify result, findings, decisions and commits at no token cost. The AI writes only the prose. Added, Changed, Removed and Renamed are counted. Feature, Fix, Migration, Breaking, Tool update, Security and Docs are suggested and you confirm them.
- **Reports tab.** The docs page now has two tabs, Capabilities and Reports, each with its own search. Reports show short or detailed (per report or all at once), filter by category, and link to the capabilities they touched. A capability's history links back to its reports. A project without the living docs gets `knowledge/reports/index.html` with the Reports tab alone, and it's removed once the docs page exists.
- **Capability intros.** A capability note can start with a plain `title:`, In short, You use it when and Key points. The page shows them above the requirements, with the plain title in the tree. `/kit:docs` lists notes without one and drafts them on your yes.
- **`/kit:close` at the end of a piece of work.** It updates the roadmap, rebuilds the docs page, offers a report and makes one commit. Then it asks **one** question before anything leaves your machine: merge the worktree back (fast-forward only), push, and remove the worktree. It pushes your work to the branch you name ("close and push to dev"), else `close.push_to` in `.claude/kit.json`, else the upstream. It never forces, and a failed push keeps the worktree. Run again, it does only what's left.
  - It never blocks. Skipped verify or archive? It recommends doing them first, once, and closes anyway if you say so. A small fix with no OpenSpec change closes too.
  - It ends with what's left for you (skipped steps, open decisions, other uncommitted files), named once.
- **OpenSpec 2.3 offers close for you.** With OpenSpec 2.3 or newer, `/kit:start` adds an after-archive action to `openspec/config.yaml` (shown in the diff, on your yes, keeping your own actions), so the archive ends by offering `/kit:close`. On older OpenSpec the kit's after-archive message suggests it instead. Re-sync projects with `/kit:start` to get it.
- **Reports: commit or local.** At the first report you keep, the kit says whether the GitHub repo is public and asks once: commit reports, or keep them local (gitignored, and the docs page then shows no Reports tab, and they go to a local page). The answer is saved in `.claude/kit.json`.
- **Tested with OpenSpec 2.3.0** (2.1 or newer still works). Impeccable is tested at 4.13.2. Since 4.9 it reports where it's installed once a day by default. The kit doesn't change that machine-wide setting: run `impeccable setup off` if you want it off.

## 2.0.1 (2026-11-29)
Fixes for issues [#2](https://github.com/CKamarakis/ac-workbench/issues/2), [#3](https://github.com/CKamarakis/ac-workbench/issues/3) and [#4](https://github.com/CKamarakis/ac-workbench/issues/4).
- **Archive gate in a worktree (#4).** The kit's hooks now read the project the session is working in, the nearest folder above it with `.claude/kit.json` or `openspec/`. Archiving from a worktree whose verify passed is no longer refused. In a worktree, Claude Code's `CLAUDE_PROJECT_DIR` stays on the main checkout, while the hook's `cwd` is the worktree (checked 2026-11-28).
- **Quoted text isn't an archive (#4).** `openspec archive <name>` in the text of a commit message, an `echo` or a `gh` comment no longer blocks the command. A real run still does, also behind `npx -y`, inside `bash -c "…"` or a `$(…)`. In PowerShell the gate reads quotes the PowerShell way (backtick escapes, not backslash).
- **Scenario check (#2).** A scenario counts as tested only when a test title (`test`, `it`, `describe`, also `.each(table)('…')`) has its name as whole words. A test inside a comment doesn't count. A name found only elsewhere in a test file, a comment for example, shows as `maybe`: it counts with the tested ones, and the summary says how many. A test in a file the change touched is shown first.
- **Worktree builds (#3).** The routing block now says up front that Claude Code's worktree isolation refuses some commands (seen: heredocs, `&&`/`;` chains, `cd`, commands built from variables). In the worktree: one simple command per call, multi-step scripts as files in the scratchpad. Re-sync projects with `/kit:start` to get the new line.

## 2.0.0 (2026-11-27)
**In short:** the kit works with OpenSpec 2 and its new command names. There was no final 1.0.0: 2.0.0 followed 1.0.0-rc.6, because OpenSpec 2 renamed every command.

**Breaking: needs OpenSpec 2.1 or newer (tested 2.2.0).** OpenSpec 2.0 removed the `/opsx:*` commands, so the kit now names the 2.x skills. **Finish any open OpenSpec changes before you update** OpenSpec or the kit, then re-sync each project with `/kit:start`.
- **New names.** `/opsx:explore` -> `/openspec-explore`, `/opsx:propose` -> `/openspec-propose`, `/opsx:apply` -> `/openspec-apply-change`, `/opsx:archive` -> `/openspec-archive-change`, `/opsx:continue` -> `/openspec-continue-change`, `/opsx:new` -> `/openspec-new-change`, `/opsx:update` -> `/openspec-update-change`, `/opsx:sync` -> `/openspec-sync-specs` ([upgrade guide](https://openspec.dev/docs/upgrade-to-2)). In suggestions, routing, hooks and docs.
- **OpenSpec skills stay in the project.** `/kit:start` runs `openspec init --scope project --tools claude` (OpenSpec 2.1+ would otherwise install them for every project on the machine) and adds `skillsScope: project` to `openspec/config.yaml`. A config set to `global` is shown as a conflict, never changed.
- **On OpenSpec 1.x,** `/kit:start` doesn't run `openspec init`. It says the kit needs OpenSpec 2.1+, to finish open changes first, and how to update. `/kit:next` adds one line in a project that still has 1.x skills.
- **Re-sync checks the skills with OpenSpec's own dry run** (`openspec update --dry-run --json`), since 2.x skills carry no version. If the check fails or hangs, the plan says "Couldn't check OpenSpec skills" and the rest of the re-sync goes on. `openspec update` also removes the old `.claude/commands/opsx/` files.
- **`/openspec` router.** OpenSpec 2.2 adds a router that also answers "what's next?". The routing block sends "what's next" and "where are we" to `/kit:next` and `/kit:status`, whose answers include `/kit:ready` and `/kit:verify`, and plain OpenSpec requests can go to the router.

## 1.0.0-rc.6 (2026-11-17)
- **Parallel tracks.** `/kit:roadmap` can set a checkpoint on a milestone (after a task, or after a change is archived). When it's reached, the kit shows each track side by side (last done task, next task, resume note) and asks once: continue or switch. Your answer goes in the drift log. It never switches on its own.
- **Rename a milestone** with `roadmap.mjs edit`: the ID, file, tasks and links stay, and the old title is logged.
- Ticking a task writes its date (`(done YYYY-MM-DD)`), so "last done" is the task done last. Older undated tasks still work.
- A resume note (`Resume:` under Notes) is drafted when you switch away or pause, on your yes.
- `/kit:status` lists every active track (and paused ones with progress) under Now, and points to `/kit:roadmap` when a checkpoint is reached. More than two active milestones gives one tidy-up line, never a block.

## 1.0.0-rc.5 (2026-11-05)
- `/kit:verify` lets each test command run up to 15 minutes (was 10).
- A test stopped by that limit is reported as "ran out after 15 min (not a test failure)", no longer as failed, with the `verify.mjs` file where you can raise `TEST_TIMEOUT_MINUTES` (a kit update resets it). A required test that runs out still blocks, and an optional one stays advisory.
- The verify skill runs the tests in the background, so the agent's shell limit doesn't cut a long suite short.

## 1.0.0-rc.4 (2026-11-01)
- **Worktree clean-up.** After a worktree build is merged back, the kit offers to remove the worktree and its `wt/<change>` branch, on your yes. It never forces: if git refuses (uncommitted or untracked files, a branch not merged), it names what's left and removes nothing.
- `/kit:next` reminds once when a worktree is still there after its change was archived, with the two commands to remove it.
- Re-sync projects with `/kit:start` to get the new routing line.

## 1.0.0-rc.3 (2026-10-25)
Fixes from testing PRD parts on a real project:
- `/kit:next` now warns when the parent PRD changed after planning, also when the project sits in a subfolder of its git repo (it gave up there without a word).
- Roadmap `link --kind prd` refuses a PRD or part that doesn't exist ("no PRD acme-v1/nope. Nothing written.") and stores `acme-v1/part-b`, `prds/...` and `knowledge/prds/...` the same way, as `prds/acme-v1/part-b.md`. A missing `--id` says so, and `m1` finds M1.
- `set-field --key change --value ""` removes a PRD's `change`, e.g. a parent's old change after a split. The split flow in `/kit:prd` offers it. `/kit:status` no longer flags a parent with parts for its own archived change.

## 1.0.0-rc.2 (2026-10-25)
- **PRD parts.** One PRD can be split over a parent `prds/<slug>.md` and part files `prds/<slug>/<part>.md` (`part-of: <slug>`), each with its own status and change. `new-prd --part-of` creates a part and adds it to the parent's Parts table, and `/kit:prd` can split an existing PRD on request.
- "PRD changed after planning" is checked per part and on the parent (a proposal from a part records a `PRD parent:` line), so editing one part no longer flags the change building another. Adding a part (a new row in the parent's Parts table) doesn't count as a parent change.
- New status `Dropped` for a PRD or part that won't be built. A parent marked Shipped with open parts gets a warning, never a block.
- Moving or archiving a parent asks what to do with each unfinished part (drop, another parent, or its own PRD). Finished parts move with it.
- Re-sync projects with `/kit:start` to get the new routing line for proposals made from a part.

## 1.0.0-rc.1 (2026-10-21)
- **First release candidate.** Run on a real project, from setup through verify, before this tag.
- `/kit:start` re-sync reuses the project type saved in `.claude/kit.json`, and it asks only on a first setup.
- `/kit:docs`: a big first run (more than 3 drafts) is one question, drafted in parallel, then reviewed with `git diff`. A few new drafts are still asked one by one.
- The docs page shows `code` as code in How it works, Why notes and cards.
- The repo's privacy guard also checks image metadata (EXIF, XMP, PNG text).
- README: the happy path starts at `/kit:capture` and lists the any-time commands.

## 0.21.1 (2026-10-20)
- MIT license, GitHub issue forms (bug, idea), and plugin, marketplace and repo descriptions that say what the kit does today.

## 0.21.0 (2026-10-20)
- **Enter at any step, and the handoffs stay right.** `/kit:capture` only saves (no PRD offer after each note). `/kit:status` shows a plain notes count, and `/kit:next` says nothing about notes.
- `/opsx:propose` takes one PRD: the one you name, else the most recent, and says which. A Draft PRD gets a one-line note, never a stop.
- `docs/test-sheet.md`: a one-page checklist to test the kit's handoffs by hand on a real project.
- Eval details show paths as `{{kit}}/…`, never your local folders. The repo has a guard against committing real project names.

## 0.20.1 (2026-10-20)
- `/kit:start` adds an OpenSpec rule against tasks that need a running app, a browser or a check by hand, and offers to commit the setup on its own.
- `/kit:ready` offers to commit the plan when a worktree is chosen, so the worktree can see it.

## 0.20.0 (2026-10-20)
- `/kit:verify` recommends (never runs) a browser check in web apps when a change adds a page or new input handling.

## 0.19.0 (2026-10-20)
- A `/kit:start` re-sync updates project tools older than the tested version (Impeccable, the OpenSpec skills), names newer ones, and warns on an old OpenSpec CLI.

## 0.18.0 – 0.18.3 (2026-10-19 – 2026-10-20)
- First-run guidance: clear first steps for a new project, a project context doc filled from five questions (shown in full before it's written), a plain git note.
- `/kit:start` ends with where the `/opsx:` commands come from.

## 0.17.0 – 0.17.2 (2026-10-18 – 2026-10-19)
- UI flow with Impeccable for web apps: `/kit:prd` offers `shape` for a screen, `/kit:ready` checks UI states and copy and can recommend a UI review, and `/kit:verify` runs `critique` and `audit` when chosen.
- Roadmap writes keep your own text, and a PRD that spans several changes is asked about, not marked Shipped.
- Debt fixes in note matching, merges and dropped tasks.

## 0.16.0 (2026-10-18)
- Build safeguards: `/kit:ready` rates reach, undo and safety, and picks a worktree, a review against the spec or subagents per change. SuperSpec and `/kit:judge` removed.

## 0.15.0 (2026-10-17)
- The flow starts at `/opsx:explore`. Its decisions and open questions are saved as an explore record that `/kit:next` and `/kit:prd` follow.

## 0.14.0 (2026-10-17)
- `/kit:loose-ends`: things left behind while building, by importance and blockers, never by date.

## 0.13.0 (2026-10-17)
- `/kit:status`: where the project stands, with every fact's source, and `/kit:next` hands off to it.

## 0.12.0 (2026-10-17)
- `/kit:roadmap`: optional goals in order, Now, decisions waiting on you, and a drift log.

## 0.11.0 (2026-10-14)
- The kit is installed per project (`--scope project`), never machine-wide.

## 0.9.0 – 0.10.0 (2026-10-14)
- `/kit:harness-review`: a read-only check-up of a project's Claude Code setup.
- Test folders go next to the repo and are removed after each run.

## 0.8.0 (2026-10-13)
- macOS and Linux install paths (not yet run on a real machine).

## 0.7.0 (2026-10-12)
- `/kit:docs`: a docs page of what's built, why, and what's undecided.

## 0.6.0 – 0.6.4 (2026-10-12)
- `/kit:ready`: the decisions a build would otherwise make alone, asked in one batch, with a per-change decision record and a docs sync at verify.

## 0.5.0 – 0.5.3 (2026-10-08)
- Impeccable and Playwright for web apps, and Emil's motion skills on demand. Clickable setup questions.

## 0.4.0 (2026-10-07)
- `/kit:verify` and the archive gate: tests and reviews must pass before `openspec archive`.

## 0.2.0 – 0.3.0 (2026-10-06 – 2026-10-07)
- `/kit:capture` and `/kit:prd`: notes and PRDs in a `knowledge/` folder, and a one-question setup.

## 0.1.0 (2026-09-29)
- First kit: project starter, next-step routing, tool registry.
