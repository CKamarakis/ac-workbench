# ac-workbench

A Claude Code kit for building products with AI. It runs the full product workflow, from the first idea to release, so you can focus on the product and the decisions that shape it.

**Who it's for:** product managers, founders and builders who use Claude Code to build something lasting and professional, beyond a quick prototype.

- **Discovery that holds up.** Your notes become a PRD (product requirements document), and the PRD is challenged before anything is built: an evidence check, and a review by a fresh agent that looks for gaps.
- **Better decisions, less fatigue.** Before the build, the kit brings you the open questions in one batch, each with the context and options you need. Every answer is recorded with its reason.
- **Less rework, faster to market.** Mistakes are caught early, before Claude spends hours building the wrong thing: a rough mockup when a layout is hard to picture, a readiness check of the plan, then tests, a security and code review, and pictures of every changed screen before "done". A change that fails these checks can't be archived.
- **Full transparency, from PRD to product.** What you planned and what you built stay connected. The kit flags a PRD that changed after planning, keeps the specs in line with the code, and maintains a design system so screens stay consistent.
- **Everything documented.** A docs page of what was built and why, a report for each change, and a health check of the whole project.
- **Pick up where you left off.** The roadmap, status and next step stay current, so you can pause a project, return weeks later, or run several agents at once.

**Built on [OpenSpec](https://github.com/Fission-AI/OpenSpec).** The kit follows OpenSpec's spec-driven method and extends it into a complete workflow for product managers: discovery before the plan, and quality checks, documentation and tracking after it.

## Status

**Version 2.6.** The kit is used daily by its author and has been run end to end on a real web app.
- Tested on **Windows** with Claude Code and Node. macOS and Linux install paths exist but haven't been run on a real machine yet.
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
   /kit:setup    once per machine: installs the tools it needs (asks first)
   /kit:start    sets up this project (shows each change, writes on your yes)
   ```
4. **Build something.** Write down an idea, then let the kit guide you:
   ```
   /kit:capture  a recipe app where friends share their weekly dinners
   /kit:next     tells you the next step, every time you ask
   ```
   Small ideas work best for a first try: one screen or one feature.

Some steps use a lot of tokens, such as `/kit:verify` and the visual check. [Limits](#limits) has the numbers.

**What the first run adds to your project:** `knowledge/` for notes and PRDs, `openspec/` for plans, a short `docs/project-context.md` that Claude reads before planning, a block of rules in `CLAUDE.md`, and the kit's settings in `.claude/`. Each change is shown first, and the kit offers to commit the setup on its own.

**On Windows,** installing a tool may show an admin prompt. Click Yes, because Claude can't click it for you.

### Update

Run these in your project folder:
```bash
claude plugin marketplace update ac-workbench
claude plugin update kit@ac-workbench --scope project
```
Then restart Claude Code, check the version with `/kit:ping`, and run `/kit:start` to bring the project up to date. More in [Update the kit](#update-the-kit).

Or just ask Claude to update the kit for you. It knows the commands, and it has been waiting all day for something to do.

## Words you'll see

| Word | What it means |
|---|---|
| **PRD** | Product requirements document: what you're building, for whom and why. A page or two |
| **OpenSpec** | A free planning tool the kit uses. It turns a PRD into a plan Claude builds from |
| **Spec** | The plan's requirements, each with examples of how it should behave |
| **Change** | One piece of work in OpenSpec, from plan to finished code |
| **Explore** | A conversation with Claude to think an idea through. The kit saves what you decided in an **explore record** |
| **Worktree** | A second copy of your project folder where Claude builds, so your main folder stays untouched until you merge |
| **Loose ends** | Small things left behind while building, kept on one list so they don't get lost |

## The happy path

You can start at any step: an idea, an old PRD, a change half done. Each step knows what to take from the one before.

```
 an idea, typed or dictated
    |
    |   /kit:capture              Save your thoughts as a note. Tip: use
    |                             Claude Code's /voice and just say it
    v
    |   /openspec-explore         Think it through with Claude (optional).
    |                             Decisions and open questions are saved
    v
    |   /kit:prd                  Claude writes the PRD (optional). It uses
    |                             the explore record and suggests the notes
    |                             that fit from your whole notes folder.
    |                             Then it challenges the PRD: an evidence
    |                             check and a fresh review for gaps
    v
    |   /openspec-propose         The plan: proposal, specs, design, tasks.
    |                             A rough mockup when a layout is hard to
    |                             picture
    v
    |   /kit:ready                The open questions in one batch, with the
    |                             context to decide, and how careful the
    |                             build should be
    v
    |   /openspec-apply-change    Claude builds it: code and tests
    v
    |   /kit:visual-check         Web apps: desktop and phone pictures of
    |                             the changed screens, layout mistakes fixed
    v
    |   /kit:verify               Tests, a security and code review, and the
    |                             requirements that have no test. A change
    |                             that fails can't be archived
    v
    |   /openspec-archive-change  Done: the specs are updated
    v
    |   /kit:close                Roadmap, docs page, report and one commit,
    |                             then one question before merge and push.
    |                             It shows the CI result after the push
    v
 shipped
```

## What else it can do

The main flow is all you need to build something. These skills help you keep track, check quality and keep a record.

### Know where you are

| Skill | What it does |
|---|---|
| `/kit:next` | Tells you the next step and which skill to use |
| `/kit:status` | Where the project stands: what's built, what's under way and what's next |
| `/kit:roadmap` | Your goals in order, what you're working on now, and the decisions waiting on you |
| `/kit:loose-ends` | One list of the small things left behind while building, so nothing gets lost |

![/kit:status: what the project is, what's built, what's under way and what's next](docs/images/kit-status.png)

### Check quality and design

| Skill | What it does |
|---|---|
| `/kit:visual-check` | Web apps: pictures of every changed screen at desktop and phone size. Claude fixes clear layout mistakes and asks you about matters of taste |
| `/kit:design-system` | Web apps: writes your design system, lists the components you have and finds the ones built twice, so new screens reuse what exists. It never changes your code |
| Component page | Next.js apps: offered by `/kit:design-system`. A Storybook site with one page per DESIGN.md component, showing its variants live and its DESIGN.md description. New components are added as you build |
| `/kit:health` | A check-up of the whole project: warning lights, what's getting worse, and the parts of the code most likely to need work. An optional AI review goes deeper |

### Keep the record

| Skill | What it does |
|---|---|
| `/kit:explore-record` | Saves what an explore decided and left open, so the PRD and the plan build on it |
| `/kit:report` | A short or detailed report of one change: what was built, why, and what you should know |
| `/kit:docs` | A docs page of everything built, why, and how it looks, with the change reports in a second tab |

![The docs page: each feature in plain words, how it works, key points, and why it was built this way](docs/images/docs-page.png)

### Set up and maintain

| Skill | What it does |
|---|---|
| `/kit:setup` | Installs the tools the kit needs on this computer |
| `/kit:start` | Sets up a project, or updates its setup after a kit update |
| `/kit:worktree` | Gives a build its own copy of the project, so several agents can work at once |
| `/kit:ping` | Checks that the kit is installed and shows its version |
| `/kit:tool-review` | A monthly check of the kit's tools: update, keep or drop each one |
| `/kit:harness-review` | A check-up of how the project is set up for Claude Code, with up to three fixes |

## Limits

- **Tested on Windows.** macOS and Linux should work, but haven't been tried on a real machine yet.
- **Claude Code only.** The kit is a Claude Code plugin and doesn't run in other AI coding tools.
- **Best for web apps.** Web apps get every check, including screen pictures, design and browser tests. Other projects get the main flow and the core checks. There's no special support for Python or backend projects yet.
- **It costs tokens** from your Claude plan. The heaviest steps are `/kit:verify`, `/kit:ready` and `/kit:docs`. Skills load only when you use them. The one measured step is `/kit:visual-check`: about 217k tokens and 24 minutes for one mid-size change on a real app, so it checks at most 5 screens before asking, and it's optional.
- **One person per repo.** Two people working in one repo will get conflicts in the kit's records and docs page. Support for several people is next on the roadmap.
- **Needs OpenSpec 2.1 or newer,** which `/kit:setup` installs for you.

---

# Reference

## Install details

The kit is installed **per project**, never for the whole machine, so it stays out of repos that aren't set up with it. The install is recorded in the project's `.claude/settings.json`. Someone who clones the project runs the same install command. Until then, Claude Code tells them the kit isn't installed there. `claude plugin list` shows the kit once per project it's installed in, and `claude plugin list --json` names each folder (`projectPath`).

The kit loads the next time you start Claude Code in that folder (or run `/reload-plugins` in a session that's already open). Machine tools: [`docs/setup.md`](docs/setup.md).

### Update the kit

The commands are in the [Quickstart](#update). Two things to know:
- Use `update`. Running `install` on a project that already has the kit keeps the old version.
- Finish any open OpenSpec changes before a major update (a new first number, such as 2.0). The [CHANGELOG](CHANGELOG.md) says what each version needs.

After `/kit:start`, the kit offers to commit its updated setup on its own, so it doesn't mix with your work.

### Remove the kit from a project

```bash
claude plugin uninstall kit@ac-workbench --scope project
```

`--scope project` matters: without it, the command looks at your user-level plugins, not this project's. Then remove what the kit added, if you want: the block between `kit:routing:start` and `kit:routing:end` in `CLAUDE.md`, the block between `kit:start` and `kit:end` in `.gitignore`, and `.claude/kit.json`. Your own files stay yours: `knowledge/` (notes, PRDs), `docs/project-context.md`, and `openspec/` (keep it if you keep using OpenSpec).

## What `/kit:start` does

Run it once in the project folder, and again after a kit update to bring the project's setup up to date.
- On a first setup it asks **one question**: the project type. For a Next.js app it recommends the web app type (`web-ui`). Later runs reuse the saved type and say so.
- It sets up git, OpenSpec, the workflow rules in `CLAUDE.md`, a project context doc, the `knowledge/` folder, and the tools for that type, all for this project only.
- Changes to files you already have are shown as diffs and need your yes.
- Specialist tools, such as Emil Kowalski's animation skills, are not installed up front. They're added when a change needs them.

## Quality gates

- **What blocks an archive:** a failing required test, a web app with no test command, a high-severity security finding, and in web apps a failing type check, browser test or build. You can override one, with a reason that is recorded.
- **What only advises:** review comments, changed files without tests, lint, optional test suites, the docs sync and open decisions. Your call.
- **Decisions** from `/kit:ready` and the docs sync are kept per change in `decisions.md`. Open ones (including "Later") come back in `/kit:next`, `/kit:verify` and at archive, as a reminder, never a block.
- **Where they run:**
  - tests and reviews: `/kit:verify`. The security review runs only when the change touches login, permissions, stored data, uploads, the API or `.env` files, or was rated high on safety. A kit hook blocks `openspec archive` until the change has a passing report.
  - CI: after a push, `/kit:close` reads the CI result of the pushed commit and says when it's red.
  - tests before every push: opt-in per project.
  - a **visual check** (web apps): asked once at the start of apply, when the change has screens. Pictures at desktop and phone width, before verify. Only clear layout mistakes are fixed. Working pictures stay on your computer.
  - a **browser check** (Playwright: log in, click through the changed flows, screenshots): only when you ask, for example before a release. Its findings are advice.
  - secrets: `/kit:setup` installs [gitleaks](https://github.com/gitleaks/gitleaks), but the kit doesn't add a check before each commit. To check every commit, add `gitleaks git --pre-commit --staged` to a git pre-commit hook in your project.
- **When a build or test fails on a library API,** the kit tells the agent to look up current docs (context7, no sign-in).

The hooks ship in the kit plugin and do nothing outside kit projects.

## The knowledge folder

```
 knowledge/
   notes/        one Markdown file per note (<date>-<title>.md), in topic folders if you like
   prds/         one PRD per file, with status and the notes it came from
   explore/      explore records: what an explore decided and left open
   assets/       images and screenshots
   docs/         the docs page (index.html, rebuilt by /kit:docs and at archive), notes per
                 sub-feature (a plain title, in short, how it works, why), tools.md
   reports/      the reports page, only in a project without docs/ (each report lives in
                 its change's report.md)
   foundations/  cards for technical choices that shape more than one sub-feature
   roadmaps/     the roadmap, one file per milestone, and the drift log, one file per
                 entry in drift/ (/kit:roadmap)
   health/       health check pages (/kit:health), kept on your computer by default
   loose-ends/   the loose ends, one file each (/kit:loose-ends)
   archive/      moved here on request, and the kit never reads it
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
| **Impeccable** | per project, web apps | Design checks from `/kit:prd`, `/kit:ready`, `/kit:verify` and `/kit:design-system`. Its hooks run on their own in that project |
| **Playwright CLI** | per project, web apps (CLI per machine) | For the visual check after a build you said yes to, and when you ask for a browser check |
| **Emil Kowalski's skills** | on demand (in trial) | For animation and interface-detail work, when a change needs it |

Everything else in [`toolkit.yaml`](toolkit.yaml) was evaluated and is **not in use**. Its verdict says why.

## How tools are chosen

Every tool the kit knows lives in [`toolkit.yaml`](toolkit.yaml), with:
- why it's there
- what it costs, in money and in context
- whether it's adopted, in trial, later or dropped
- the evidence behind that verdict (trial notes in [`evals/trials/`](evals/trials/)).

Run `npm run registry` to check it and print which tool owns each step of the workflow. Field reference: [`docs/registry.md`](docs/registry.md).

## Developing the kit

```bash
npm test             # unit tests
npm run evals        # eval cases for every kit skill
npm run registry     # check toolkit.yaml, rebuild plugins/kit/data/toolkit.json
npm run smoke:check  # says whether kit files changed since the last passing smoke test
npm run smoke        # the whole kit end to end in a throwaway project (must pass before a release)
```

- **Order of work, Now and the drift log:** [`knowledge/roadmaps/`](knowledge/roadmaps/roadmap.md) (kept with `/kit:roadmap`).
- **Decisions and context:** [`docs/project-context.md`](docs/project-context.md).
- **Planned and active changes:** [`openspec/changes/`](openspec/changes/).
- **Secret scanning:** commits pass a gitleaks pre-commit hook. Enable it once per clone with `git config core.hooksPath .githooks`.

## License

MIT, see [`LICENSE`](LICENSE).
