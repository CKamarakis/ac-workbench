# Design

## Context

Two problems from a design-system run on Acme with kit 2.6.1. See the proposal for the evidence.

## Decisions

### D1. Popup props join the common props
`open`, `onOpenChange`, `defaultOpen`, `asChild`, `align`, `alignOffset`, `side` and `sideOffset` become `POPUP_PROPS` in `design-system.mjs`. Radix and shadcn give them to every popup, menu and dialog, so sharing them never links two components.
- **They still count towards a component's size.** Small components link on 2 shared props when that's at least half of the smaller one's props. Leaving popup props out of that count would make a popup look small, so two generic props like `value` and `label` would link it to something unrelated (code review finding).
- **Left as signals on purpose:** `onClose` and `disabled`. On the Acme copy they link EmbedViewer with CardImageViewer and AttachmentButton with LinkNoteButton, which may be real near-copies.
- **Calibration on a copy of Acme:** 15 groups before and 12 after. All three dropped were false:
  - ItemIcon with ItemMenu (`item`, `open`).
  - The three shadcn popup contents (positioning props).
  - A five-member group (EmbedPopover, LinkPopover, PlanBackgroundPalette, TurnIntoCardDialog, ShareDialog) held together by `open` and `onOpenChange`. Without them EmbedPopover and LinkPopover share only `editor`, and the other three do different jobs.
  - The other 12 groups are unchanged.

### D2. The install command comes from the registry
`design-system.mjs storybook-install --dir .` prints `npm create storybook@<v> -- --yes --type nextjs --features docs test a11y ai --package-manager <pm> --no-dev`.
- `<v>` is Storybook's `reviewed_version` in `plugins/kit/data/toolkit.json`. `create-storybook` pins `storybook` to its own version (11.0.7 asks for `storybook` 11.0.7), so the whole setup follows it. When `/kit:tool-review` updates `reviewed_version` after a trial, installs follow with no skill edit.
- `<pm>` comes from `package.json`'s `packageManager` field, else the first lockfile found from the project folder up to the git root: `pnpm-lock.yaml` gives pnpm, `yarn.lock` yarn, `bun.lock` or `bun.lockb` bun, `package-lock.json` npm. With neither, npm. Looking up to the git root covers an app inside a workspace, where the lockfile sits at the root (code review finding). This was the agent's job before, and the script does it the same way every time.
- No `reviewed_version`: `@latest`, with a line saying the kit didn't test it.
- **Trade-off:** projects don't get Storybook fixes until the kit re-tests a newer version. The monthly tool review covers that.

### D3. A Windows block is named, never worked around
On "An Application Control policy has blocked this file", the skill says Windows security (Smart App Control) refused a file it doesn't know, names the file from the error, and offers the usual undo. It never suggests turning off a Windows security setting and never tries another way around it. It offers to try again later (unverified: Smart App Control decides from a file's reputation, so a new file may be let through once it's better known).
- **Evidence it isn't always the version:** on this machine, with Smart App Control on, the parser bindings 0.155.0, 0.159.0 and 0.164.0 all load (2026-12-23). The block on Acme didn't happen again here.

## Risks

- Pinning doesn't prove the block won't come back. D3 covers that case.
