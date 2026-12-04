---
title: Testing the kit itself
---

## In short
Lets the kit's maintainer test the whole kit on this machine with one command, without AI and at no cost, and says when a new test run is due.

## You use it when
- You changed kit files and want to know whether a smoke test run is needed.
- You're about to make a release or a tag.
- You updated a tool such as OpenSpec.

## Key points
- `npm run smoke` runs only when asked. It stops at the first failed step and shows what it expected and what it found.
- `npm run smoke:check` lists the kit files changed since the last passing run. Docs, notes and plans don't count.
- `npm test` also checks the plugin files Claude Code loads, so a broken manifest or skill never reaches a user.
- A pass on Windows says nothing about macOS. The record names the system it passed on.

## How it works, roughly
`npm run smoke` runs every kit script and the archive gate in a throwaway project in `../temp`, with the real OpenSpec and no AI, in about 20 seconds. `npm run smoke:check` compares kit files with the last passing run.

## Why

- **End-to-end smoke test without AI**: tests the whole kit from this machine at no cost. GitHub CI on three systems was moved to later.
- **Smoke test runs only on request**: keeps `npm test` fast. The judge says when a run is due instead.
- **Smoke-test judge**: file-based rather than a risk judgment, so it is predictable and free.
