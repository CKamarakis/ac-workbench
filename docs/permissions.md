# What the kit can do on your computer

Plain answers to two questions: what will the kit touch, and when does it ask you first?

Claude Code still asks for its own permissions as usual. The kit doesn't change your allow or deny rules, so it can't skip those questions for you.

## It always asks you first

- **Before it installs anything.** `/kit:setup` lists the tools you're missing with the exact install commands, then installs only the ones you pick.
- **Before it changes a file you already have.** `/kit:start` shows every change as a before-and-after view and writes only when you say yes.
- **Before it adds a specialist tool to a project.** Emil Kowalski's animation skills, for example, are added only when a piece of work needs them.
- **Before it commits your setup.** After `/kit:start`, it asks whether to commit what it just set up.
- **Before anything leaves your computer.** `/kit:close` asks one question before it merges, pushes or removes a work folder. It never forces a push.
- **Before it keeps a report or adds a loose end.** Both are drafted in the chat first.
- **Before the AI review in `/kit:health`.** It shows how many tokens the review would use and runs it only on your yes.

## What it does without asking

- **Three small checks run on their own,** only in projects set up with the kit:
  - Before Claude runs a terminal command, the kit stops `openspec archive` (marking a piece of work as finished) until that work has passed `/kit:verify`. You can override it and give a reason, which is saved.
  - When you start the step after an explore (`/kit:prd`, `/openspec-propose` or `/kit:next`), it reminds Claude to save what the explore decided first.
  - When a session starts in the kit's own repo, it says when a tool review is due. It's silent in your projects.
- **It saves what an explore decided** at the end of `/openspec-explore`. It only ever adds to that record, and you can say "don't keep it" to undo the save.
- **It reads your project and runs your tests** when you call `/kit:verify` or `/kit:health`. A health check reuses the tests from your last verify when the code hasn't changed since.
- **It writes a health page** to `knowledge/health/` when you run `/kit:health`. The first time, it adds that folder to `.gitignore`, so the pages stay on your computer. Say `"health": {"pages": "commit"}` in `.claude/kit.json` to commit them instead.
- **It sets up a worktree for a build** when the plan chose one. `/kit:worktree` creates a copy of your project in `.claude/worktrees/`, links or installs its packages, and copies your `.env` files into it so the tests can run. It never overwrites an `.env` file and never prints what's in one. The copies stay on your computer and are removed with the worktree.
- **It keeps a list of your kit projects** on your computer, in `~/.claude/kit/projects.json`: each project's name, its folder and the date `/kit:start` set it up. Nothing reads it yet. It never leaves your computer, and you can delete it any time.

## When it goes online

- **Installing tools.** `/kit:setup` and `/kit:start` download from winget, Homebrew, npm or the Claude Code plugin marketplace, and only after your yes.
- **Reviews.** `/kit:verify` runs Claude Code's own code review, and its security review when the change needs one. Both use your Claude plan like any other request. The AI review in `/kit:health` does the same, only on your yes.
- **CI results.** After a push, `/kit:close` asks GitHub for the CI result of the pushed commit, through the `gh` command you're signed in with.
- **Dependency audit.** `/kit:health` runs `npm audit`, which sends your project's list of dependencies to npm, like `npm install` does. Turn it off with `"health": {"audit": false}` in `.claude/kit.json`.
- **Library docs.** When a build fails on a code library, Claude may look up that library's current docs through context7, a free docs service. No sign-in is needed.
- **Component page.** In a Next.js app, `/kit:design-system` installs Storybook from npm, only after your yes. Storybook sends its makers anonymous usage data (the command, its version, how many stories) when it starts or builds. That's Storybook's own setting, not the kit's. Turn it off with `core: { disableTelemetry: true }` in `.storybook/main.ts`, or the `STORYBOOK_DISABLE_TELEMETRY=true` environment variable, which also stops the first message it sends at start-up ([Storybook's telemetry page](https://storybook.js.org/docs/configure/telemetry)).
- **Impeccable** is the design-check tool the kit adds to web app projects. By default it tells its makers once a day where it's installed. That's Impeccable's own setting, not the kit's, and you can turn it off with `impeccable setup off`.

The kit itself sends nothing to its author. It has no sign-ins and never asks for API keys or passwords.

## What it never does

- **Install itself for your whole computer.** The kit and its plugins go into each project separately. Only command-line tools like git are installed for the whole machine.
- **Change Claude Code's permission rules.**
- **Read your archive.** Notes you move to `knowledge/archive/` stay out of every step.
- **Touch projects that don't use it.** Its checks switch themselves off anywhere without the kit's setup files.

## Taking it out

See [Remove the kit from a project](../README.md#remove-the-kit-from-a-project). Your notes, PRDs and plans stay yours.
