---
title: The list of tools the kit knows
---

## In short
One file, `toolkit.yaml`, lists every tool the kit knows about: why it's there, what it costs, which step it owns, how to install it and whether it's adopted, on trial or dropped. Setup, the starter and `/kit:next` all read from it.

## You use it when
- You want to know why a tool is in the kit, or why one was dropped.
- You add a tool, change its verdict or update its tested version.

## Key points
- `npm run registry` checks the file and stops with a clear error for a missing field, a wrong value or two tools claiming the same step.
- Each tool keeps a history of verdicts. Old verdicts are never rewritten.
- Adopted and trial tools must say how to check and install them on Windows, macOS and Linux, or `none` when there's nothing to install.
- It also holds the test policy for each project type, which `/kit:verify` follows.

## How it works, roughly
You edit `toolkit.yaml` by hand. `npm run registry` validates it, writes `plugins/kit/data/toolkit.json` for the kit's scripts and prints the lane map.

## Why

- **Registry is human-readable and hand-editable**: `toolkit.yaml` is edited by hand (comments, readable). A validator writes JSON for the scripts, so they need no YAML parser. [[zero-dependency-scripts]]
- **Registry records verdict history**: a tool becomes a default only after its docs are read, it is trialled, and the verdict is recorded with evidence.
- **Entries declare how to check and install**: one command per platform, or one `all` command when it's the same everywhere, so copies of a command can't drift apart. `none` is used when there's nothing to install, so setup never runs a sentence as a command.
