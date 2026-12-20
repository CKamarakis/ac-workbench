# ac-workbench

A Claude Code kit for building products. You write down an idea, and the kit helps you and Claude turn it into a PRD (a short product requirements document), then a plan you review, then working code with tests. It also installs the tools each project needs, and only in that project.

**Who it's for:** someone who builds products with Claude Code (a product manager, a founder, a solo builder) and wants more than "just ask Claude": a written plan before the build, the open decisions asked before they're made silently, tests and reviews before anything is called done, and a record of *why* things are the way they are.

## Status

**Version 2.2.** The kit is used daily by its author and has been run end to end on a real web app.
- Tested on **Windows** with Claude Code and Node. macOS and Linux install paths exist but haven't been run on a real machine yet.
- Built for one person per repo.
- Feedback is welcome: [open an issue](https://github.com/CKamarakis/ac-workbench/issues/new/choose).

**Before you install:** [what the kit can do on your computer](docs/permissions.md), and when it asks you first.

## Quickstart

You need [Claude Code](https://code.claude.com), [Node](https://nodejs.org) and [git](https://git-scm.com).

1. **Once per machine,** add the kit's marketplace (this enables nothing by itself):
   ```bash
   claude plugin marketplace add CKamarakis/ac-workbench
   ```
2. **In your project folder,** install the kit for this project only:
   ```bash
   claude plugin install kit@ac-workbench --scope project
   ```
3. **Start Claude Code there** and run:
   ```
   /kit:setup    first time on this machine: checks and installs git, gh, gitleaks, OpenSpec (asks first)
   /kit:start    sets up this project: asks the project type, shows every change as a diff, writes on your yes
   /kit:next     tells you what to do next, any time
   ```

**What the first run adds to your project** (each change is shown first and needs your yes):
- `knowledge/` for your notes and PRDs
- `openspec/` for plans, and `docs/project-context.md`, a short page about your project that Claude reads before planning
- a block of workflow rules in `CLAUDE.md`, a block in `.gitignore`, and the kit's settings in `.claude/`

It then offers to commit this setup on its own, so it doesn't mix with your work.

**On Windows,** installing git or another tool may show a Windows admin prompt. Click Yes, because Claude can't click it for you.

**To update to a new version,** run these in your project folder:
```bash
claude plugin marketplace update ac-workbench
claude plugin update kit@ac-workbench --scope project
```
Then restart Claude Code, check the version with `/kit:ping`, and run `/kit:start` to re-sync. More in [Update the kit](#update-the-kit).

Or just ask Claude to update the kit for you. It knows the commands, and it has been waiting all day for something to do.

## Words you'll see

| Word | What it means |
|---|---|
| **PRD** | Product requirements document: what you're building, for whom and why. A page or two |
| **OpenSpec** | A free planning tool the kit uses. It turns a PRD into a plan Claude builds from |
| **Change** | One piece of work in OpenSpec, from plan to finished code |
| **Explore** | A conversation with Claude to think an idea through. The kit saves what you decided in an **explore record** |
| **Worktree** | A second copy of your project folder where Claude builds, so your main folder stays untouched until you merge |
| **Loose ends** | Small things left behind while building, kept on one list so they don't get lost |

## The happy path

You can start at any step: an idea, an old PRD, a change half done. Each step knows what to take from the one before.

```
 an idea, typed or dictated
    |
    |   /kit:capture              saves it as a note in knowledge/notes/
    v
    |   /openspec-explore         think it through with Claude. The decisions and
    |                             open questions are saved as an explore record
    v
    |   /kit:prd                  a PRD from your notes and that record (optional),
    |                             with a check of its evidence and, on your yes, a
    |                             fresh review for holes before it's Ready
    v
    |   /openspec-propose         the plan: proposal, specs with Given/When/Then,
    |                             design, tasks
    |                             (while planning, a rough mockup when a layout is hard
    |                             to picture, opened on your computer and never kept)
    v
    |   /kit:ready                the decisions the build would otherwise make alone,
    |                             asked in one batch, and how careful the build should be
    |                             (worktree, review against the spec)
    v
    |   /openspec-apply-change    code and tests
    v
    |   /kit:visual-check         (web apps, if you say yes at the start) desktop and
    |                             phone pictures of the changed screens, layout fixed,
    |                             the results on a local page
    v
    |   /kit:verify               tests, security and code review, every scenario
    |                             mapped to a test
    v
    |   /kit:report               what was built, why, and what you should know,
    |                             drafted in the chat, and saved only if you say keep
    |                             (optional)
    v
    |   /openspec-archive-change  done: the specs are updated
    v
    |   /kit:close                roadmap, docs page, report and up to 3 pictures, one commit, then one
    |                             question before merging back, pushing and removing
    |                             the worktree ("close and push to dev" picks the branch)
    v
 shipped


 Any time:

    /kit:status           where the project stands: what it is, what's built,
                          what's under way, what's next

    /kit:next             the next step from where you are

    /kit:docs             your docs page: what's built, why, what's undecided,
                          how it looks, and a Reports tab with the reports you kept

    /kit:roadmap          your roadmap: goals in order, Now, decisions waiting on you

    /kit:loose-ends       what was left behind while building, by importance

    /kit:health           how healthy the whole project is: warning lights, what's
                          getting worse, hotspots, and an AI review if you say yes

    /kit:design-system    web apps: your design system in DESIGN.md, the
                          components you have, and the things built twice

    /kit:worktree         set up a worktree to build in, or remove one safely

    /kit:harness-review   a check-up of how the project is set up for Claude Code
```

![/kit:status: what the project is, what's built, what's under way and what's next](docs/images/kit-status.png)

## Limits

- **Windows-tested only** so far (see Status).
- **Project types:** `web-ui` (web apps, with UI review and browser checks on request) and `none` (everything else). No Python or backend-specific type yet.
- **It costs tokens** from your Claude plan. The heaviest steps are `/kit:verify` (it runs a security review and a code review), `/kit:ready` and `/kit:docs`. Skills only load when you call them. The one measured step is `/kit:visual-check`: about 217k tokens and 24 minutes for one mid-size change on a real app, so it checks at most 5 screens before asking, and it's optional.
- **One person per repo.** Two people on one repo will get conflicts in the kit's decision records and docs page.
- **Planning runs on [OpenSpec](https://github.com/Fission-AI/OpenSpec),** which `/kit:setup` installs. The `/openspec-*` skills are OpenSpec's (2.x. Version 1.x called them `/opsx:*`).

---

# Reference

## Install details

The kit is installed **per project**, never for the whole machine, so it stays out of repos that aren't set up with it. The install is recorded in the project's `.claude/settings.json`. Someone who clones the project runs the same install command. Until then, Claude Code tells them the kit isn't installed there. `claude plugin list` shows the kit once per project it's installed in, and `claude plugin list --json` names each folder (`projectPath`).

The kit loads the next time you start Claude Code in that folder (or run `/reload-plugins` in a session that's already open). Machine tools: [`docs/setup.md`](docs/setup.md).

### Update the kit

The kit's marketplace doesn't update on its own. To get a new version:

```bash
claude plugin marketplace update ac-workbench
claude plugin update kit@ac-workbench --scope project
```

**Kit 2 needs OpenSpec 2.1 or newer** (tested with 2.4.1). OpenSpec 2 renamed `/opsx:*` to `/openspec-*`. Finish any open OpenSpec changes before you update, then update OpenSpec (`npm install -g @fission-ai/openspec`), the kit, and re-sync each project with `/kit:start`. See [CHANGELOG](CHANGELOG.md).

Use `update`: `install` on a project that already has the kit keeps the old version. Restart Claude Code, check the version with `/kit:ping`, then run `/kit:start` to re-sync. It offers to commit the setup on its own, so it doesn't mix with your work.

### Remove the kit from a project

```bash
claude plugin uninstall kit@ac-workbench --scope project
```

`--scope project` matters: without it, the command looks at your user-level plugins, not this project's. Then remove what the kit added, if you want: the block between `kit:routing:start` and `kit:routing:end` in `CLAUDE.md`, the block between `kit:start` and `kit:end` in `.gitignore`, and `.claude/kit.json`. Your own files stay yours: `knowledge/` (notes, PRDs), `docs/project-context.md`, and `openspec/` (keep it if you keep using OpenSpec).

## What `/kit:start` does

Run it once in the project folder, and again only to re-sync after a kit update.
- On a first setup it asks **one question**: the project type (for a Next.js app it recommends `web-ui`). A re-sync reuses the saved type and says so.
- It sets up git, OpenSpec, the `CLAUDE.md` workflow rules, a project context doc, the `knowledge/` folder, and the tools for that type, all for this project only.
- Changes to files you already have are shown as diffs and need your yes.
- Heavier tools (Superpowers) are listed as **available on demand**. They're added when a change needs them, not up front.

## Skills

### The main flow: from an idea to shipped

This is all you need to build something. Run them in order, or start at any step. Not sure where you are? Ask `/kit:next`.

| Step | Skill | What it does |
|---|---|---|
| 1 | `/kit:capture` | Save an idea, dictation, link or screenshot as a note |
| 2 | `/openspec-explore` | Think it through with Claude. `/kit:explore-record` saves what you decided and left open (optional) |
| 3 | `/kit:prd` | Draft a PRD from your notes, update it without overwriting your edits, mark it Ready. Before Ready it can get a fresh review: a new agent that hasn't seen your chat looks for holes, and you pick which findings to keep. Say "challenge this PRD" to ask for one at any time (optional) |
| 4 | `/openspec-propose` | The plan: proposal, specs, design and tasks |
| 5 | `/kit:ready` | Before the build: ask the open decisions in one batch, pick the build safeguards. For a web app's screens, it first shows the components you already have that fit. Never blocks |
| 6 | `/openspec-apply-change` | Claude builds it: code and tests |
| 7 | `/kit:verify` | Before archive: tests, security and code review, scenarios without a test, docs sync |
| 8 | `/openspec-archive-change` | Done: the specs are updated |
| 9 | `/kit:close` | Roadmap, docs page, report and one commit, then one question before merging back, pushing and removing the worktree. After the push, it shows the CI result |

The `/openspec-*` skills come from [OpenSpec](https://github.com/Fission-AI/OpenSpec), which the kit installs and sets up.

### What else it can do

Use these when you need them.

**Know where you are**

| Skill | What it does |
|---|---|
| `/kit:next` | The next step and which skill to use |
| `/kit:status` | Where the project stands: what's built, under way and next. Read-only |
| `/kit:roadmap` | Optional roadmap: goals in order, Now, decisions waiting on you |
| `/kit:loose-ends` | Things left behind while building: debt, friction, kept findings, ideas |

**See it and check it**

| Skill | What it does |
|---|---|
| `/kit:visual-check` | Web apps: after the build (asked once at the start of apply) or when you say "check how it looks". Claude takes desktop and phone pictures of the changed screens, fixes clear layout mistakes, asks you about taste, reports what doesn't match the spec, and shows it all on a local page. You keep up to 3 pictures at `/kit:close` |
| `/kit:design-system` | Web apps: one first run that writes or tidies DESIGN.md (with Impeccable), lists your reusable components with their files, and finds things built twice. You sort them in one reply: same thing, variant or different. Merges go to loose ends, to build later. It never changes app code |
| `/kit:health` | One dated page on the whole project: warning lights (tests, smoke test, dependency audit, secrets hook, verify reports, size and time limits), what's getting worse, the 5 hotspots and when it's time to refactor. An AI review of the hotspots runs only after you see its token estimate and say yes. Pages stay on your computer unless you choose to commit them |

**Explain what was built**

| Skill | What it does |
|---|---|
| `/kit:report` | A short or detailed report of one change, active or archived, drafted in the chat first. Saved only if you say keep |
| `/kit:docs` | The project's docs page, in two tabs: Capabilities (what's built, why, what's undecided, and how it looks in the pictures kept at close) and Reports. Each tab has its own search |

**Bigger builds**

| Skill | What it does |
|---|---|
| `/kit:worktree` | Build in a separate folder (a worktree), so several agents can work at once: one command sets it up (packages, `.env` files, Next.js types) and one removes it safely on Windows, never forced |

**Set up and look after the kit**

| Skill | What it does |
|---|---|
| `/kit:setup` | Install or check the machine tools |
| `/kit:start` | Set up or re-sync a project |
| `/kit:ping` | Check that the kit is installed |
| `/kit:tool-review` | Monthly check of the kit's tools: update, hold or drop each one |
| `/kit:harness-review` | Read-only check-up of the project's Claude Code setup, at most three fixes |

## Quality gates

- **Block:** a failing required test, a missing required test command (for `web-ui`), a high-severity security finding. You can override one, with a reason that is recorded.
- **Advise:** everything else (review comments, changed files without tests, optional test suites, the docs sync, open decisions). Your call.
- **Decisions** from `/kit:ready` and the docs sync are kept per change in `decisions.md`. Open ones (including "Later") come back in `/kit:next`, `/kit:verify` and at archive, as a reminder, never a block.
- **Where they run:**
  - secrets: `/kit:setup` installs [gitleaks](https://github.com/gitleaks/gitleaks), but the kit doesn't add a check before each commit. To check every commit, add `gitleaks git --pre-commit --staged` to a git pre-commit hook in your project.
  - tests and reviews: `/kit:verify`. A kit hook blocks `openspec archive` until the change has a passing report.
  - tests before every push: opt-in per project.
  - a **visual check** (web apps): asked once at the start of apply, when the change has screens. Pictures at desktop and phone width, before verify. Only clear layout mistakes are fixed. Working pictures stay on your computer.
  - a **browser check** (Playwright: log in, click through the changed flows, screenshots): only when you ask, e.g. before a release. Its findings are advisory.
- **When a build or test fails on a library API,** the kit tells the agent to look up current docs (context7, no sign-in).

The hooks ship in the kit plugin and do nothing outside kit projects.

## The knowledge folder

```
 knowledge/
   notes/      one Markdown file per note (<date>-<title>.md), in topic folders if you like
   prds/       one PRD per file, with status and the notes it came from
   assets/     images and screenshots
   docs/       the docs page (index.html, rebuilt by /kit:docs and at archive), notes per sub-feature (<path>.md: a plain title, in short, how it works, why), tools.md
   reports/    the reports page, only in a project without docs/ (reports themselves live in each change's report.md)
   foundations/ cards for technical choices that shape more than one sub-feature (app-wide, or <product>/)
   archive/    moved here on request, and the kit never reads it
```

Plain Markdown in your repo: no external service, no quota. Notes you add by hand as `.md` are picked up as they are.

## Tools in use, and when they load

Skills load only when called. Hooks and workflow plugins act on their own, so they're kept to what each project needs.

| Tool | Installed | When it runs |
|---|---|---|
| **kit** | per project | Skills when called. Its hook acts only in kit projects: it blocks `openspec archive` until `/kit:verify` passes |
| **OpenSpec** | CLI per machine, skills per project | When you plan or build (`/openspec-…`) |
| **git, gh, gitleaks** | per machine (`/kit:setup`) | When called. gitleaks only checks commits if you add it to a pre-commit hook (see Quality gates) |
| **`/code-review`, `/security-review`** | built into Claude Code | From `/kit:verify`, or when you call them |
| **context7** | nothing to install | When the agent needs current library docs |
| **Impeccable** | per project, type `web-ui` | UI design checks from `/kit:prd`, `/kit:ready` and `/kit:verify`. Its hooks run on their own in that project |
| **Playwright CLI** | per project, type `web-ui` (CLI per machine) | For the visual check after a build you said yes to, and when you ask for a browser check |
| **Superpowers** | on demand | When a change's safeguards choose a subagent build or test-first |

Everything else in [`toolkit.yaml`](toolkit.yaml) was evaluated and is **not in use**. Its verdict says why.

## How tools are chosen

Every tool the kit knows lives in [`toolkit.yaml`](toolkit.yaml), with:
- why it's there
- what it costs, in money and in context
- whether it's adopted, in trial, later or dropped
- the evidence behind that verdict (trial notes in [`evals/trials/`](evals/trials/)).

Run `npm run registry` to validate it and print the lane map (one owning tool per workflow phase). Field reference: [`docs/registry.md`](docs/registry.md).

## Developing the kit

```bash
npm test             # unit tests
npm run evals        # eval cases for every kit skill
npm run registry     # validate toolkit.yaml, regenerate plugins/kit/data/toolkit.json
```

- **Order of work, Now and the drift log:** [`knowledge/roadmaps/`](knowledge/roadmaps/roadmap.md) (kept with `/kit:roadmap`).
- **Decisions and context:** [`docs/project-context.md`](docs/project-context.md).
- **Planned and active changes:** [`openspec/changes/`](openspec/changes/).
- **Secret scanning:** commits pass a gitleaks pre-commit hook. Enable it once per clone with `git config core.hooksPath .githooks`.

## License

MIT, see [`LICENSE`](LICENSE).
