---
title: Installing the machine's tools in one go
---

## In short
`/kit:setup` checks the command-line tools and plugin marketplaces the kit needs on this machine and installs the missing ones in one go, after your yes.

## You use it when
- You set up a new machine.
- `/kit:start` says a tool like git or OpenSpec is missing.

## Key points
- Safe to run again. A second run finds everything present and changes nothing.
- One failed install doesn't stop the others. The summary shows the failure with a hint to fix it.
- It never turns on workflow plugins or the kit for every project. It warns if it finds one turned on that way, and changes nothing without your yes.
- It finds tools that are installed but not on your PATH, and warns when two OpenSpec installs print different versions.

## How it works, roughly
It reads the machine tools from the registry, checks each one, lists what's missing, and installs on your yes. Each install uses the command for your platform: Homebrew on macOS and Linux, and the existing commands on Windows.

## Why

- **Workflow plugins are never enabled globally**: you work in repos you don't own, and kit tools must be active only where the kit set the project up. When the kit itself is found installed for every project, the fix comes in a safe order: install it in each kit project first, then remove the global install. The other way round would remove the kit everywhere, and `/kit:start` can't run without it. [[tools-per-project]]
- **Missing Homebrew is reported, not installed**: installing Homebrew needs you (an admin password, prompts), so the kit only points to brew.sh.
- **Setup uses the current platform's install command**: macOS and Linux both use Homebrew, one tested command set, rather than per-distro packages that can't be tested here.
- **Two OpenSpec installs named**: a global npm install goes into whichever npm comes first on your PATH, so a second copy can stay old without you noticing. The kit runs the first one it finds, so the warning shows which copy that is.
