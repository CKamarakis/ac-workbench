---
title: Check-up of your Claude Code setup
---

## In short
`/kit:harness-review` looks over a project's Claude Code setup and tells you what's working and what's missing. You get a map, a rating for eight areas and at most three fixes, each with a reason.

## You use it when
- You want to know whether your Claude Code setup is any good.
- You wonder what to improve in how you use Claude Code on a project.

## Key points
- It works in any Claude Code project, with or without the kit. Kit checks only appear in kit projects.
- It never changes a file. The report stays in the chat and is saved as a note only on your yes.
- Each area is rated OK, PARTIAL or GAP: context, tools, memory, loops, verification, guardrails, feedback and observability.
- It doesn't repeat Claude Code's own checks. It tells you when `/doctor prompt-audit` or `/skill-doctor` is worth running.

## How it works, roughly
A script lists the setup at no token cost: instruction files, skills, hooks, permissions, MCP servers, plugins and memory files. It reads only names, sizes and types of memory files, never their text. The agent then judges each area from a fixed checklist.

## Why

- **Setup scan**: a script does the counting and the agent does the judging. That saves tokens on every run and makes the scan testable. Memory files are listed without their text, so personal notes are never printed.
- **Built-in checks are pointed to, not repeated**: Claude Code already checks instruction content and skill cost. A skill can't run those checks itself (not documented), so the review tells you which one to run.
- **Kit checks only with the kit**: the review is meant for any Claude Code user, which makes it the kit's most shareable piece. The project context doc is flagged past 60 lines. That's a judgment, not a measured limit: the template is 30 lines and Acme's filled-in doc is 41.
- **Read-only, report on a yes**: a saved note names only the project's own items and shows your personal skills and plugins as counts, so a note in a public repo leaks nothing personal.
