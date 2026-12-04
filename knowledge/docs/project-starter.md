---
title: Setting up a project with the kit
---

## In short
`/kit:start` sets up a new or existing project in a few minutes: git, OpenSpec, the routing rules in `CLAUDE.md`, a project context doc and the tools for your type of project. Run it again later to bring the project up to date with a newer kit.

## You use it when
- You start a new project, or want the kit in a project you already have.
- The kit was updated and you want the project to pick up the new rules and tool versions.

## Key points
- The only setup question is the project type. On a re-sync it reuses the type saved in `.claude/kit.json`.
- Nothing is overwritten without a yes. Changes to your files are shown as diffs and confirmed together.
- Tools are installed for this project only, never for every project on the machine.
- The kit needs OpenSpec 2.1 or newer. With an older OpenSpec it doesn't set up OpenSpec and tells you how to update.

## How it works, roughly
Plan first, then apply: the starter works out the files, tools and diffs, asks for the project type and one yes, then writes. In `CLAUDE.md` and `.gitignore` the kit owns only the text between its own markers. A re-sync can update the files alone and leave the tools as they are.

## Why

- **Re-runs never overwrite existing files**: the kit edits only its marked blocks, so your edits survive with simple string handling and no merge logic.
- **Setup asks one question**: in the live trial, setup questions with no need in sight were noise. Tools that cost context while idle wait until a change needs them. `web-ui` is offered first because most kit projects are web apps, but it's marked "Recommended" only when a file proves it, so other projects aren't pushed the wrong way.
- **Project tools are installed per project**: [[tools-per-project]]
- **Re-sync brings tools to the tested version**: a tool newer than the kit tested is never downgraded, because that could break a project you already moved forward. Update commands take no version, so an update lands on the latest release, which can be newer than tested. The plan says so.
- **Project context filled at setup**: the draft is shown in full in the message before the question, because the question box cuts text off and a yes to text you can't see isn't a yes. The kit asks which files to draft from first, because you own what the doc says about your project.
- **OpenSpec skills stay in the project**: OpenSpec 2.1 installs its skills for every project by default. The kit asks for project scope and also writes `skillsScope: project` into the OpenSpec config, so the choice travels with the repo. [[tools-per-project]]
- **Kit 2 needs OpenSpec 2.1 or newer**: OpenSpec 2 renamed the `/opsx:*` commands to `/openspec-*` skills, and the kit names only the new ones. OpenSpec 1.x also rejects the `--scope` option the kit needs. Supporting both versions was ruled out, so below 2.1 the starter stops and says how to update.
- **OpenSpec tasks avoid manual checks**: a planned task "Verify in the browser" once stopped a build at 7 of 8 tasks. A rule in the OpenSpec config stops such tasks from being written at all, which is cheaper than catching them later.
