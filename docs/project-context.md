# ac-workbench: project context

Living context doc. OpenSpec reads it before every proposal (see `openspec/config.yaml`). Keep it short: history lives in the archived changes, the roadmap, the drift log and the foundation cards. Formerly `prd-pipeline`, renamed on 2026-09-29.

## Problem

Starting a project with Claude Code means setting up the same tools, rules and workflow every time, and judging each new tool from scratch. Plans, decisions and loose ends get lost between sessions, so the next session starts without them.

## Users

A solo builder with many projects, who guides an agent from idea to shipped change and relies on the kit's records to pick up where the last session stopped. Later, a few friends who install the kit from the README.

## What it does

"I use it to set up a project with good defaults in minutes, and to take an idea through PRD, plan, build, verify and archive with records I can trust."

- A marketplace repo (`.claude-plugin/marketplace.json`) with one plugin, `kit`, in `plugins/kit/`: skills, zero-dependency scripts, templates and the generated `data/toolkit.json`.
- Skills: start, setup, next, status, roadmap, capture, prd, ready, verify, visual-check, report, docs, close, loose-ends, explore-record, harness-review, tool-review, ping.
- The tool registry `toolkit.yaml` records each tool's verdict and evidence (`npm run registry`).

## Rules the agent must follow

- `CLAUDE.md` holds the working rules: kit and tools per project only, throwaway test folders in `../temp`, real projects called "Acme", smoke test, version bump.
- Free to run beyond the existing Claude plan. Local only: no hosted services.
- Windows 11 first (Git Bash and PowerShell). macOS is untested.
- Anything not checked against official docs is marked **unverified**.

## Not now

- Notion, Asana, Google Docs or any MCP as the home of PRDs and notes. They stay Markdown in `knowledge/`.
- Sharing notes or PRDs across projects.
- Features for teams and clients (milestone M29 explores them).

## Decided

The reasons are in the foundation cards (`knowledge/foundations/`) and each change's `design.md`.

- Markdown in the repo is the source of truth for notes and PRDs (`markdown-in-the-repo`).
- Scripts compute the facts, skills only judge and word them (`facts-by-script`, `zero-dependency-scripts`).
- The kit and its tools are installed per project, never at user scope (`tools-per-project`).
- A PRD can span several changes (`prd-across-changes`).
- Quality gates block only on failing required tests, a missing required test command, or a high-severity security finding. Everything else advises.
- Consuming projects keep their own OpenSpec. The kit sets it up and feeds it context.

## Open questions

- Order of work, Now and the decisions waiting on the user: `knowledge/roadmaps/` (`roadmap.mjs report`).
- Things left behind while building: `knowledge/loose-ends.md` (`/kit:loose-ends`).

## Links

- Repo: https://github.com/CKamarakis/ac-workbench (public)
- Roadmap: `knowledge/roadmaps/roadmap.md`. Specs: `openspec/specs/`. Archive: `openspec/changes/archive/`
- Notes and PRDs: `knowledge/` (`/kit:capture`, `/kit:prd`). Trial evidence: `evals/trials/`
- Docs page: `knowledge/docs/index.html` (`/kit:docs`)
