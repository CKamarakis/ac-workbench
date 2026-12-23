# Proposal

## Why

A design-system run on Acme (kit 2.6.1, 2026-12-23) hit two kit problems.
- **False near-copies.** The shortlist counts `open` and `onOpenChange` as a sign that two components are the same thing. Every popup, menu and dialog takes them, so they say nothing. On a copy of Acme, 3 of the 15 groups exist only because of props like these: ItemIcon with ItemMenu (`item`, `open`), the three shadcn popup contents (positioning props every Radix popup takes), and five popovers and dialogs held together by `open` and `onOpenChange`.
- **An untested Storybook.** The component page installs `storybook@latest`. The kit tested 11.0.7 (`reviewed_version`), and 11.1.0 came out since. On Acme the installer stopped with "An Application Control policy has blocked this file" (Windows Smart App Control refusing `@oxc-parser/binding-win32-x64-msvc`). The run reported it well, but `@latest` means each install can pull files the kit never ran.

The block didn't happen again here: with Smart App Control on, the parser bindings of 11.0.7 (0.155.0), 11.1.0 (0.159.0) and the newest (0.164.0) all load. So pinning makes installs match what the kit tested, but it isn't proven to prevent the block.

## What Changes

- The shortlist ignores the props a UI library gives every popup: `open`, `onOpenChange`, `defaultOpen`, `asChild`, `align`, `alignOffset`, `side`, `sideOffset`. They still show in a group's reason when other props link it.
- A new script command, `design-system.mjs storybook-install --dir .`, prints the install command with the Storybook version the kit tested (`reviewed_version` in the registry) and the project's package manager. The skill runs that command instead of `@latest`. With no tested version on record, it falls back to `@latest` and says so.
- When Windows blocks a file during the setup, the skill says it's a Windows security setting, names the file, changes no Windows setting, and offers the usual undo. Trying again later is offered (unverified: Windows may let a file through once it knows it better).
- Kit 2.6.2.

```
/kit:design-system step 9, on a yes
   |
 storybook-install --> npm create storybook@<reviewed_version> ... --package-manager <from lockfile>
   |                       (no reviewed_version: @latest, said so)
 install fails?
   +-- "Application Control policy has blocked this file" --> Windows setting, name the file, offer undo / retry later
   +-- other error --> as before: error, files so far, undo offer
```

## Capabilities

### New Capabilities

### Modified Capabilities
- `design-system`: the near-copy shortlist ignores popup props, and the component page installs the tested Storybook version and explains a Windows block.

## Impact

- `plugins/kit/scripts/design-system.mjs` (common props, `storybook-install`), `plugins/kit/skills/design-system/SKILL.md` (step 9), `toolkit.yaml` install note, tests and evals.
- When `/kit:tool-review` updates Storybook's `reviewed_version`, new installs follow it with no other edit.
