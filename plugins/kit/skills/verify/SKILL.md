---
name: verify
description: Check an OpenSpec change before it is archived - run the project's tests (by its type's test policy), list changed files without tests, run /security-review (only when the change touches login, data, uploads or the API) and /code-review on the change, sync the change's specs and design with what was built (docs sync), and write a verify report; failing tests and high-severity security findings block the archive. Use when the user asks to verify, check or review a change before closing it, when all tasks of a change are done, or when an archive was blocked for a missing or failing verify report.
---

# Kit verify

Checks one change and writes `openspec/changes/<change>/verify.md`. **HARD** items block `/openspec-archive-change` (a kit hook enforces it); **ADVISORY** items are for the user to decide.

| HARD (blocks) | ADVISORY (user's call) |
|---|---|
| a required test script fails (in a web-ui project also the type check, the browser tests and the build, when they run) | changed source files without a matching test, a failing lint |
| a required test script is missing (when the project type's policy says so) | code-review findings, lower-severity security findings |
| a **high**-severity security finding (and a **medium** one when the change's Safeguards choose medium security findings blocking) | policy checks such as a browser check for UI flows |
| | scenarios without a test, review-against-the-spec findings and edge-case probes, UI review findings, the user's OK before merge (when chosen) |

All steps go through the script, run from the project folder:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" <command> --dir . --change <name> [--json]
```
If it prints `error:`, show it and stop.

## Steps

1. **Pick the change.** The one named by the user, or the active change whose tasks are all done. Ask if it's unclear.
2. **Start the tests, then review while they run** (spec: quality-gates "Recording while the tests run"). First run `verify.mjs others --dir .`. When it names another verify run in this project, ask once with **AskUserQuestion**: "Wait for it (Recommended)", since two full runs slow each other down and tests sensitive to timing can fail by chance, or "Start now". On wait, add `--wait` to the run below: it writes the report at once, so you can record reviews while it waits, and it starts by itself when the other one ends, or after an hour. Then start `verify.mjs run --dir . --change <name>` in the background (`run_in_background`). It writes the report at once, with the result `running`, then runs the policy's `npm run <script>` commands. Each may take up to 15 minutes, and your shell tool may stop a foreground command sooner (Claude Code's stops them at 10 minutes). **Don't wait for it:** do steps 3 to 7 while it runs, recording as you go. When it ends, it reads the report again and keeps everything recorded meanwhile, so nothing is lost. Read the final report only after it finishes. One run per round is enough:
   - Start the run only after the round's fixes are in. A run started before them tests old code.
   - Never re-run only to record a review, a scenario link or the docs sync. Those are recorded straight into the report.
   - On the same code, a new run keeps the scripts that passed (the report says "reused") and runs only the ones that failed, ran out of time or never ran. So after one failure, just run it again. Pass `--fresh` only when the user asks for a new run, to rule out a flaky test, or after a fix the code doesn't show, such as a new `.env` value or a reinstall.
   - A row that says `failed first, passed on a repeat` (or `ran out of time first`) may be a flaky test: name it to the user, also when the result is `pass`.
   - A report left `running` (the run was stopped) blocks the archive: start the run again.
   - **Which commands** (spec: toolkit-registry "Web-ui policy runs the checks that broke later"): in a web-ui project, the run also runs the project's own `typecheck`, `test:browser` (or `test:e2e`, `e2e`) and `lint` scripts when they exist, without asking. A failing type check or browser test blocks. Lint is advice. Some browser test scripts call real services or a deployed site: when `package.json` shows that, tell the user before the first run.
   - **The build, offered once** (spec: quality-gates "Build offered on risky changes"): when the run's summary has an `offer    build: <why>` line (a new dependency, config files or pages changed), ask the user once with **AskUserQuestion**, naming the reason and that it takes a few minutes. Yes: `verify.mjs run --dir . --change <name> --with build` (the other tests are reused, and the build then runs on every later run of this change). No: `verify.mjs run --dir . --change <name> --skip build` (no new tests run, and it isn't offered again). The user can ask for the build at any time. A test listed as `ran out after 15 min` was stopped by the kit's limit, not failed: tell the user so, and that the item names the `verify.mjs` file where they can raise `TEST_TIMEOUT_MINUTES` (a kit update resets it). If the change already had a `verify.md` the kit didn't write (e.g. another tool's), the script keeps it as `verify-earlier.md` and lists it (`E:report`): read it and tell the user about anything still open in it, such as unfinished tasks or sign-offs.
3. **Security review, only when it's needed** (spec: quality-gates "Security review only for risky changes"). The run works it out from the changed files (login and sessions, permissions, stored data, uploads, API routes, middleware, env files, payments, browser security, admin pages, CI and deploy files), any new package in a `package.json`, risky code in the added lines (`child_process`, `eval(`, `innerHTML` and similar) and the Safeguards' safety rating.
   - **The report shows it as `not needed`** (with the reason): skip this step and say so in one line. Run it only when the user asks, and then record it as below.
   - **The run says `security review needed: <why>` (the files, a new package or the risky code it found)**, or the report has no `not needed` line: run it as below.
   The script records `not needed` itself. Never record it yourself, and never skip a needed review for time.

   Run `/security-review` on this change's files. For each finding, record it:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" finding --dir . --change <name> --source security --severity high|medium|low --text "<one line: what and where>"
   ```
   Map the review's own wording to **high** only for exploitable issues (injection, auth bypass, secret exposure, unsafe deserialisation…); otherwise medium or low.
   Then record **how** it ran:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" reviewed --dir . --change <name> --source security --how ran
   ```
   `/security-review` reviews the branch against `origin/HEAD`, according to its published source (unverified for every Claude Code version). First run `git rev-parse --verify --quiet origin/HEAD`. **No `origin/HEAD`** (no remote, or its default branch was never fetched): it can't run, so say so and do the substitute below on `git diff <the change's base>` instead. With a remote but no `origin/HEAD`, `git remote set-head origin --auto` sets it (unverified), on the user's yes.

   **Uncommitted code:** `/security-review` lists only the branch's committed files, so code that isn't committed may be invisible to it. Check with `git status --short`, looking at code files only (not `openspec/` or the knowledge folder).
   - **None of the change's code is committed:** don't run it, since it would see an empty diff. Review `git diff HEAD` and the new files yourself, as below, and mark it `--how substitute --note "code not committed yet: /security-review sees an empty diff"`.
   - **Part of it is committed:** run `/security-review` for the commits, and also review `git diff HEAD` and the new files yourself. Record both sets of findings and mark it `--how ran --note "uncommitted part reviewed by hand"`.
   **If `/security-review` can't run** (an environment limit, an error): tell the user why, review the change's diff for security issues yourself, record those findings the same way, and mark it `--how substitute --note "<why the built-in couldn't run>"`. Only if neither is possible: `--how skipped --note "<why>"`. Never leave it unrecorded; the report shows a missing review.
4. **Code review:** run `/code-review` on this change's diff, record each finding the same way with `--source code` (code findings are advisory, and one recorded without `--severity` is `medium`), then `reviewed --source code --how ran` (or `substitute` / `skipped` with a note, as above).
5. **Scenarios** (every change; spec: quality-gates "Scenario-to-test check"). The run already lists each scenario of the change's delta specs and marks the ones a test title names (`named`). A `maybe` means the name is in a test file but not in a test title (a comment, other text), so it may be unrelated. For each one still `missing` or `maybe` (`verify.mjs scenarios --dir . --change <name>`), look for a test that really checks it and record it:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" scenario --dir . --change <name> --name "<capability>: <scenario>" --test <path>
   ```
   A scenario that can't be tested automatically (for example the wording of a message you write) is recorded `--by-hand --note "<how you checked it>"`, only after you really checked it. What's left stays listed as advisory; don't write tests here unless the user asks.
6. **Review against the spec** (only when the report's Safeguards section lists it; spec: quality-gates "Review against the spec"). The reviewer has no shell, so you get the diff for it: `git diff <base>..HEAD` (the change's base commit), or for an uncommitted change `git diff HEAD` plus the new files from `git status --short`. Dispatch the `kit:spec-reviewer` agent with the change name, that diff as text and whether the change is high-risk. Over about 2000 lines, save the diff to `.kit-tmp/kit-review.diff` in the project folder instead (a worktree session may not write into `.git`). If `.kit-tmp/` isn't there yet, create it with a `.gitignore` that holds `*`, so git never sees it. Never use the system temp folder. Pass that path for the agent to read, and delete the file after the review. Record each finding it returns, then how it ran:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" finding --dir . --change <name> --source spec --text "<capability: scenario | file | spec says X; code does Y>"
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" finding --dir . --change <name> --source probe --text "<what to try | what the spec expects>"
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" reviewed --dir . --change <name> --source spec --how ran
   ```
   If the agent can't run, review the specs against the diff yourself and mark it `--how substitute --note "..."`. When the Safeguards choose the user's OK before merge, ask for it once every review is recorded and the findings are handled. It never blocks the archive:
   - Show the user the report. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" facts --dir . --change <name> --json` and ask `okQuestion.text` with **AskUserQuestion**, exactly as worded, so one yes covers what follows: "Yes", "Yes, but leave out the PRD" or "the milestone" (for the ones it names), "Only the OK, ask me again at close" and "No".
   - **Yes:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" ok --dir . --change <name> --id <okQuestion.id>`, with `--leave-out prd,milestone` for what they left out and `--note "..."` when they gave one. It records the OK in the report too. Then go on with `/openspec-archive-change` and `/kit:close` without asking again. If it says the question changed (the steps or the code), ask the new one. If it names files to commit or remove, tell the user: until the branch holds exactly the approved code, close asks again.
   - **Only the OK:** `verify.mjs ok --dir . --change <name> [--note "..."]`. Close then asks its own question, also when an earlier yes had named the steps.
   - **No**, or the user takes an earlier yes back at any time: `node "${CLAUDE_PLUGIN_ROOT}/scripts/close.mjs" take-back --dir . --change <name>`.
   - A code change after the OK makes close ask again, and so does approved code that isn't committed on the branch yet.
6b. **UI review** (only when the report's Safeguards section lists `ui-review`; spec: quality-gates "UI review at verify").
   - **Design context first:** if the report lists `PRODUCT.md` or `DESIGN.md` as missing, offer `/impeccable init` (PRODUCT.md) or `/impeccable document` (DESIGN.md) before the review, on a yes.
   - **Impeccable not installed** (no `.claude/skills/impeccable`): offer the project-scope install from the registry (`npx -y impeccable install --providers=claude --scope=project`) on a yes; on a no, `reviewed --source ui --how skipped --note "Impeccable not installed"`.
   - **Run** `/impeccable critique` and `/impeccable audit` with **the change's UI files as the target** (the files in the Safeguards' "UI review because"), never the whole app.
   - **App can't run** (no dev server, missing env): review from the code and committed screenshots, and record `--how substitute --note "<why>"`.
   - Record each finding, with the path of Impeccable's report under `.impeccable/critique/` when it wrote one, then how it ran:
     ```bash
     node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" finding --dir . --change <name> --source ui --severity high|medium|low --text "<what, where> | <.impeccable/critique/... report>"
     node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" reviewed --dir . --change <name> --source ui --how ran
     ```
   UI findings are advisory, like code-review findings.
   - **Design check** (spec: quality-gates "Design check at verify"), only when DESIGN.md exists. Hard-coded colours and spacing come from the `/impeccable audit` above.
     - After Impeccable compacted DESIGN.md, the script reads the full text from `.impeccable/design-full.md` (`check` says so), and every DESIGN.md edit below goes there. Follow `/kit:design-system`'s "DESIGN.md and Impeccable's files" section for where to write, the companion refresh offer at the end of the step when this step edited DESIGN.md, and doctor's "DESIGN.md is large" note.
     - `node "${CLAUDE_PLUGIN_ROOT}/scripts/design-system.mjs" shortlist --dir . --files <the UI files the change added or changed>`: judge each group as `/kit:design-system` does, and keep only real near-copies.
     - `design-system.mjs check --dir .`: each stale file reference is a finding (`--source ui --severity low`, "DESIGN.md <entry>: `@<path>` no longer exists").
     - Record each near-copy with `verify.mjs finding --source ui --severity low --text "near-copy: <A> and <B> (<files>) | <why>"`, then ask the user to sort them in one message: same thing, variant, or different. Write the answers like `/kit:design-system` does (loose ends with `--origin verify`, or "Kept apart on purpose").
     - A near-copy of something the change didn't touch: the choices are fix now or loose end, with **loose end recommended**.
     - **Registered components and the component page run without the UI review too:** run them even if the Safeguards didn't choose the UI review. Registered components need DESIGN.md and UI files the change added or changed. The component page needs only the page (`stories` says `component page: present`), with or without DESIGN.md.
     - **Registered components** (spec: quality-gates "Components registered at verify"): `design-system.mjs registered --dir . --change <name> --files <the UI files the change added or changed>`. By now the components are in their final form, so this catches what ready didn't foresee.
       - Each `new` one: ask in one batch, register it in DESIGN.md (recommended when another screen would use it) or keep it local. **Register:** write its entry like `/kit:design-system` step 3, and its story when `stories` says the page is present (step 9's rules). **Local:** one line under `## Local on purpose`, the last section of DESIGN.md (add the heading if it's missing): `- **<name>** (`<file>`): <the user's reason> (user, <date>).` Later runs skip it.
       - `confirmed at ready, not registered yet`: a finding (`--severity low`, "<name> was to be registered and has no DESIGN.md entry"), and offer to write the entry now.
       - `local at ready, to record in DESIGN.md`: write each one's `## Local on purpose` line, so it outlives the change.
       - A `registered` one: read its entry (and story) next to the diff. When the change added an option, variant or state the entry or story doesn't show, it's a finding (`--severity low`, "<entry>: doesn't show <option>").
     - **Component page** (spec: quality-gates "Story tests at verify"), only when `design-system.mjs stories --dir .` says `component page: present`:
       - Each `no story` entry and each story with `no DESIGN.md entry` is a finding (`--severity low`).
       - When the change added or changed UI files, run the story tests (`test:stories`, or `npx vitest run --project storybook`). When the project's `test` script runs plain `vitest` (the setup keeps story tests out of it, but it may have been edited since), step 2's required run already ran them, and a failing story blocks there: say it's a story test, and offer to keep the story tests out of `test` (`--project` with the app's own projects), then run step 2 again. Story tests must stay advisory. Run them as `npm run test:stories -- --reporter=json --outputFile=.kit-tmp/stories.json` (`.kit-tmp/` with a `.gitignore` of `*`), then `design-system.mjs story-report --file .kit-tmp/stories.json`: the terminal never prints accessibility warnings. Each failing test is a finding (`--severity medium`, the test and what it found, e.g. the font check's message), and each accessibility warning one at `--severity low`.
       - No component page: run no story tests and say nothing about them.
     - The design check never blocks the archive. Unsorted near-copies, unregistered components and story test failures stay advisory.
7. **Docs sync** (advisory; spec: docs-sync). It brings the change's specs and `design.md` up to date with what was built, before archive copies them into the living specs.
   1. **Scan:** `verify.mjs docs-scan --dir . --change <name>`. Say when the docs were last updated and how many code commits followed. Then read:
      - the receipt items (if there's no `apply.md`, say so and work from `git log` and the diff since the docs commit);
      - the change's specs and `design.md`.
   2. **Sort each item.** Every receipt item gets exactly one place: proposed, or left out. Items under "Visible changes" are behaviors; never leave them out.
      - **Behavior** (the user can observe it) and not covered by a scenario → propose a scenario (`- **GIVEN**`/`WHEN`/`THEN`) under its requirement in the delta spec.
      - **Decision with depth** (it trades something, shapes more than one behavior, or would surprise someone later) and not in `design.md` → propose it with its reason.
        - Only in a project that uses the living docs (it has `knowledge/docs/`): if it shapes more than one sub-feature, or trades a limit for a gain across the product, **also** propose a foundation card (`knowledge/foundations/<slug>.md`, or `<product>/<slug>.md`; format in the `/kit:docs` skill), written only on a yes.
        - If it contradicts an existing card, propose setting that card to `status: replaced` with `replaced_by`, never deleting it.
      - **How the build ran** (push cadence, task dispatch, test ports, review batching) → left out. List these in one line; propose nothing.
      - Small or preference choices get no "why". Don't propose them for `design.md`.
   3. **Flag** an item when the built behavior changes what the user sees in a way the specs didn't plan, or could lose or hide data. Ask it first, as "this is what was built; is it what you want?":
      - **Keep it** → document it as is.
      - **Change it** → record it as open (`decisions.mjs add --kind confirm`, then `later`), and don't document it as final.
   4. **Unplanned dependencies:** for each `deps.added` entry with `planned: false`, ask whether to keep it. A kept one gets its reason in `design.md`.
   5. **Ask in one go** with the **AskUserQuestion** tool (up to 4 questions per call): the flags first, then the proposed updates. Show each update's full text and where it goes in your message first, numbered; the questions name them by number. Never put the text in an option preview: the box cuts long text off. **Write only on a yes.**
      - If the requirement isn't in the delta yet, copy the **whole** requirement block from `openspec/specs/<capability>/spec.md` under `## MODIFIED Requirements`, then add the scenario.
      - Run `openspec validate <name> --strict` after edits.
   6. **Record** each item through `decisions.mjs` (`add` with kind `behavior`, `decision` or `unplanned-tool`, then `decide --answer "documented" --written <path>`, or `--answer "not documented"` on a no). Then store the summary:
      ```bash
      node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" docs-sync --dir . --change <name> --proposed N --written N --declined N --left-out N [--unplanned a,b]
      ```
      Count per receipt item: proposed + left out must cover every receipt item, or the script stops and says how many are missing. Storing the summary also refreshes the report's open-decisions line, so no new run is needed. The docs sync never adds a HARD item.
8. **Loose ends from this step** (spec: loose-ends "One batch at the end of a step"): collect the advisory findings the user keeps (not fixed), and anything else put aside during verify, as one end-of-step list for `/kit:loose-ends` (kept findings as kind `accepted`, origin `review`). Offer it once, after the report; ask nothing when the list is empty.
9. **Show the report:** **HARD items first**, each with what to do; then the advisory list (including the docs sync and any open decisions). Then:
   - Result `pass`: say the change can be archived (`/openspec-archive-change`).
   - Result `fail`: offer to fix the HARD items, then re-run step 2.
   - **"Fix all"**: follow the Fix all section below, item by item.
   - **After fixing an advisory finding** (only ones the user chose to fix), mark it resolved, naming the commit:
     ```bash
     node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" resolve --dir . --change <name> --item <id> --note "fixed in <commit>"
     ```
     It moves to the report's Resolved list. Findings the user decided to keep stay as they are. A fixed HARD **review finding** (security, code, spec) is resolved the same way, and then the re-run passes. A HARD item the run generates (a failing or missing test) clears only on a passing re-run, or with the user's override.
   - **Code changed after the run** (any fix, advisory or HARD): run step 2 again before the archive. The archive gate compares a fingerprint of the code saved with the report, and blocks when the project's code changed since (everything but `openspec/`, the knowledge folder, `.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md` and `DESIGN.md`, and the paths the project lists in `.claude/kit.json` under `verify.not_code`, such as `"evals/*/runs"` for result files a project writes after verify). The run names any entry it ignores. Committing the verified code is fine. A re-run keeps the reviews, findings, resolved items, scenario links and docs sync, so record them only once.

## Fix all (spec: quality-gates "Fix all checked before a re-run")

When the user says "fix all" (or "fix 1 to 6", "fix everything") after a round, **all means all**. Partial fixes (3 of 4) cost a whole extra verify round.
1. **The list:** `verify.mjs open --dir . --change <name>`, plus the loose ends offered in this round (step 8). Name the items you'll fix, by id, before you start.
2. **Each item gets one ending:**
   - **Fixed:** a bug fix starts with a test that fails on the old code (see the routing block), then `verify.mjs resolve --item <id> --note "fixed in <commit>"`.
   - **Kept:** only when the user says it stays, or you find it's not a real problem and the user agrees. `verify.mjs keep --item <id> --reason "<the user's reason>"`. A HARD item can't be kept: fix it, or override it on the user's word.
   - A loose end from the round is closed (`/kit:loose-ends`), or kept open with the user's reason.
3. **Check before the re-run:** run `verify.mjs open` again, and check that every loose end from the round is closed or kept with the user's reason. Start the next `verify.mjs run` only when `open` says `no findings open` and no loose end is left unanswered. An overridden HARD finding counts as answered. If something is left, fix it or name it with its reason first.
4. Say in one line what was fixed and what was kept, by id.

## Browser check (on request)

**Only when the user asks** (e.g. before a release, or after a big UI change). Never as part of a default verify.

In a web-ui project, the report may list one advisory item, `H:browser`: "a browser check is worth it", when the change adds a page or route, or new input handling (pointer, touch, key, wheel, gesture, paste, mouse, drag or drop handlers). It names what it found. Tell the user and offer the check; run it only on a yes. Those are the changes where bugs showed up after the build on Acme (`evals/trials/m12-t5-browser-check-thresholds.md`). The item goes away once a browser check is recorded.

1. Start the app with `npm run dev`, or reuse one that's already running, and wait until the page responds.
2. With the Playwright CLI skill, log in using the test credentials named in `.env.local` (e.g. `KIT_TRIAL_EMAIL` / `KIT_TRIAL_PASSWORD`). Read them from the file, and never print them: let the shell read the value into the command, and send `fill`'s output to `/dev/null`, since the CLI prints the value it typed.
3. Walk the flows this change touches, including pages behind login: click, use the keyboard (Tab, arrows, Escape), and check different widths when layout matters.
4. Save screenshots into `openspec/changes/<name>/browser/`.
5. Record the outcome. Issues are always advisory and never block:
   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" browser --dir . --change <name> --result pass|issues [--issue "<what, where>"]... --shots browser/a.png,browser/b.png
   ```
6. Report what you saw, with the screenshot paths, and say which issues the code reviews hadn't caught.

## Overrides

- **Never override on your own.** Only when the user explicitly says to accept a HARD item, ask for their reason, then:
  ```bash
  node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" override --dir . --change <name> --item <id> --reason "<the user's reason>"
  ```
- The reason and date are kept in the report; the result becomes `overridden`, and the archive can go ahead.

## Pre-push (opt-in)

Only when the user asks to run tests before every push:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/verify.mjs" prepush --install --dir .
```
It never overwrites an existing pre-push hook; report what it says.

## Rules

- Don't edit `verify.md` by hand; every entry goes through the script.
- Don't archive in this skill; the user runs `/openspec-archive-change` when it passes.
- Don't commit.
