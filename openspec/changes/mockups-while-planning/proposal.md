# Proposal

PRD: knowledge/prds/screenshots-in-the-workflow/mockups-while-planning.md @ 7dec63c
PRD parent: knowledge/prds/screenshots-in-the-workflow.md @ 7dec63c

## Why

While exploring, writing a PRD or planning a change, a layout described in words is hard to picture, and the user only sees it once it's built (PRD part 2 of 3 of M27, kit 2.2.0). A rough page on the user's computer settles it in a minute.

## What Changes

- **A routing rule** in the kit's routing block: during `/openspec-explore`, `/kit:prd` and `/openspec-propose`, when a layout is hard to picture or the user asks to see it, Claude offers a rough local page, writes it inside `.git` (never committed) and opens it on a yes.
- **One line in `/kit:prd`** pointing to the same rule, where screens are described.
- What was decided goes into the planning text. The mockup isn't kept. No new command or script.

## Capabilities

### New Capabilities

### Modified Capabilities

- `skill-routing`: adds the mockup rule to the routing block.

## Impact

- `plugins/kit/scripts/lanes.mjs` (routing block), `plugins/kit/skills/prd/SKILL.md`, tests and an eval case. Projects get the rule on `/kit:start` re-sync.
