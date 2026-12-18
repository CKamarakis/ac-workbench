# Proposal

PRD: knowledge/prds/screenshots-in-the-workflow/visual-check-and-kept-pictures.md @ 7dec63c
PRD parent: knowledge/prds/screenshots-in-the-workflow.md @ 7dec63c

## Why

When Claude builds a screen, nobody looks at it until the user opens the app, and the user says layout mistakes reached them on most changes that built a screen (PRD, 2026-12-17). The kit has a browser check at verify, but only on request and for clicking through flows. Nothing looks at the layout right after the build, and nothing keeps a picture of what was built. This is part 1 of 3 of M27 (kit 2.2.0). The docs page pictures (part 3) need the kept pictures from this part.

## What Changes

- **One question at the start of apply** in a web-ui project, when the change touches screens or it's unclear: run a visual check at the end, or not. No question for work without screens or outside web-ui projects. It's a rule in the kit's routing block.
- **New skill `/kit:visual-check`**, also run on request ("check how it looks"). Claude opens each changed screen at desktop and phone width with the Playwright CLI, takes pictures, fixes clear layout mistakes and takes them again, asks about matters of taste, and reports mismatches with the spec without changing them.
- **A local results page** with the desktop and phone pictures, a caption for each, the fixes and the mismatches, opened on the user's computer.
- **New script `visual.mjs`**: the working folder per change (git-ignored), the results page, and keeping pictures.
- **Keeping 1 to 3 pictures at close.** `/kit:close` shows the change's pictures before its one commit, says they will be public once pushed when the repository is public, and copies the picked ones into the archived change's `pictures/` folder. Nothing is asked when there are none.
- The `.gitignore` block gains the working pictures folder.

```
/openspec-apply-change (web-ui, change touches screens)
   │  ask once: visual check at the end?
   ▼  yes
build ─► /kit:visual-check ─► pictures (desktop, phone) ─► fix layout ─► pictures again
   │                                              └─► spec mismatch: reported, not changed
   ▼
local results page ─► /kit:verify ─► archive ─► /kit:close: pick 1-3 pictures ─► one commit
```

## Capabilities

### New Capabilities
- `visual-check`: the visual check after building (when it's offered, what it fixes and reports, the results page) and keeping pictures with a change.

### Modified Capabilities
- None. The routing rule and the close step are specified in `visual-check`.

## Impact

- New: `plugins/kit/skills/visual-check/SKILL.md`, `plugins/kit/scripts/visual.mjs`, tests, eval cases.
- Changed: `plugins/kit/scripts/lanes.mjs` (routing rule), `plugins/kit/templates/gitignore-block.txt`, `plugins/kit/skills/close/SKILL.md` and `close.mjs` (keep step), smoke test, README, CHANGELOG.
- Tool: Playwright CLI, already in the registry (tested with 0.1.26). No new dependency.
- Projects pick up the routing rule and the `.gitignore` line on `/kit:start` re-sync.
