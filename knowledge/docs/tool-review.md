---
title: Keeping the kit's tools up to date
---

## In short
A monthly check of every tool the kit relies on. It shows what changed for each one and suggests update, hold or drop, and you decide.

## You use it when
- A session starts with "Tool review due" and names the oldest tool.
- You want to know if a tool has a new version, or something new the kit could use.

## Key points
- Nothing is installed, updated or removed without your yes for that tool.
- A tool is marked as tested with a new version only after the smoke test passes on it.
- A version that can't be looked up shows as "unknown" with the reason, never as up to date.
- The reminder only appears in a project that has `toolkit.yaml`, and only when a review is more than 30 days old.

## How it works, roughly
`/kit:tool-review` looks up each adopted or trial tool's latest version on npm, GitHub or its marketplace, and reads the release notes when the main version number changes. A script gathers the facts and records your choice in `toolkit.yaml`, and the skill judges what's new and asks you.

## Why

- **The user decides each update**: tools had drifted unnoticed (one was a whole major version behind), but updates can break the kit. So the review proposes and you choose. `reviewed_version` means "tested with", so it only changes after the smoke test passes.
- **Review reminder at session start**: it costs nothing when a session starts. It makes no network call and reads the dates with a simple line scan, and it adds one line only when a review is due. [[zero-dependency-scripts]]
