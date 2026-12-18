# Proposal

PRD: knowledge/prds/screenshots-in-the-workflow/pictures-on-the-docs-page.md @ 7dec63c
PRD parent: knowledge/prds/screenshots-in-the-workflow.md @ 7dec63c

## Why

`/kit:close` now keeps up to 3 pictures with an archived change (visual-check), but nobody sees them unless they open the folder. The docs page is where the user looks at what's built, so each feature should show how it looks now and how it looked before (PRD part 3 of 3 of M27, kit 2.2.0).

## What Changes

- **Pictures per feature on the docs page.** A change's kept pictures (`openspec/changes/archive/<change>/pictures/`) belong to every spec the change touched. A feature page shows the pictures of the newest change that kept some, and links to the pictures of older changes, with their change name and date.
- **No pictures, no change.** A feature without kept pictures looks exactly as it does today.
- Each picture opens full size. The page links to the files in the repository, so it stays small.

## Capabilities

### New Capabilities

### Modified Capabilities

- `living-docs`: adds pictures per feature.

## Impact

- `plugins/kit/scripts/docs.mjs` (model), `plugins/kit/scripts/docs-page.mjs` (render), tests, a smoke step, README and CHANGELOG.
