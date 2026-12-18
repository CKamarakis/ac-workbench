# Design

## Context

`docs.mjs buildModel` already lists, per spec, the archived changes that touched it (`touched`, newest first). Kept pictures sit in each archived change's `pictures/` folder (visual-check D6). The page is one static file, `knowledge/docs/index.html`.

## Goals / Non-Goals

**Goals:** see a feature's current look and its history from the docs page. **Non-Goals:** pictures for active changes, picking pictures again, copying or resizing them, a gallery.

## Decisions

- **D1 Pictures follow the touched specs.** A change's pictures go to every spec its delta touched, using the same list as the History section. No question (PRD).
- **D2 Linked, not embedded.** The page links to the files by a path relative to the page (`../../openspec/changes/archive/<change>/pictures/<file>`). Embedding them as data would make the committed page grow with every change. The links work wherever the repository is opened, locally or on GitHub's file view.
- **D3 Newest change's pictures shown, older ones as links.** "Newest" means the newest touching change that kept any pictures. Older ones are listed by change and date, each picture a link. At most 3 shown, since close keeps at most 3.
- **D4 Placed after "How it works" and before the requirements**, under a "How it looks" heading, so a reader sees it before the details.
- **D5 Only picture files count** (`.jpg`, `.jpeg`, `.png`, `.webp`, the names visual-check allows). Anything else in `pictures/` is ignored.

- **D6 A change that touched no spec** gets its pictures as links next to it under "Other archived changes", so no kept picture is lost (decided at ready).

## Risks / Trade-offs

- Opened from a copy of the page without the repository, the pictures don't load. The alt text names each picture.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-18. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | docs.mjs buildModel also feeds /kit:next pageStatus and the reports page. |
| Undo | low | Reverting the commits undoes it; the page is rebuilt from sources. |
| Safety | low | Shows pictures that are already committed; no secrets or network. |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec, UI review (Impeccable critique + audit)
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec, UI review (Impeccable critique + audit)
- **UI review because:** plugins/kit/scripts/docs-page.mjs (docs page)

<!-- kit-safeguards-data {"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"docs.mjs buildModel also feeds /kit:next pageStatus and the reports page."},"undo":{"level":"low","why":"Reverting the commits undoes it; the page is rebuilt from sources."},"safety":{"level":"low","why":"Shows pictures that are already committed; no secrets or network."}},"recommended":["scenario-check","worktree","spec-review","ui-review"],"chosen":["scenario-check","worktree","spec-review","ui-review"],"uiWhy":"plugins/kit/scripts/docs-page.mjs (docs page)"} -->
