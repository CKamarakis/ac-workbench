# Proposal

## Why

Impeccable 4.13.20 (adopted 2026-12-22) handles DESIGN.md in two ways the kit didn't expect. A trial on a copy of Acme found both. `impeccable design-compact --write` turns DESIGN.md into a short map and moves the full text to `.impeccable/design-full.md`. After that the kit sees 0 of 22 components, says DESIGN.md isn't usable for reuse first, and the design check passes with nothing to check. And every kit edit to DESIGN.md makes Impeccable's companion file (`.impeccable/design.json`) stale, so its doctor reports it in every kit project.

## What Changes

- The kit finds the full DESIGN.md text the way Impeccable does. It reads DESIGN.md itself, or `.impeccable/design-full.md` when DESIGN.md is Impeccable's map (it holds `<!-- impeccable:design-map -->` and the full file exists). Every kit read uses it: status, check, shortlist, stories, registered and the reuse checks.
- Kit edits to the component list go to the full text, wherever it is. When it's the compacted file, the kit says once that Impeccable's short map won't list the new component until it's compacted again.
- The component page reads the full text too, so its descriptions keep working after a compaction.
- After the kit edits DESIGN.md, it offers once per step to refresh Impeccable's companion file through `/impeccable document` (companion only). The kit never stamps the companion file itself.
- When Impeccable's doctor raises `design-md-sprawl`, the kit explains it once: it's expected in a kit project, Impeccable already hands agents a short map, and compacting is optional. The kit never compacts and never turns off Impeccable's checks.
- `toolkit.yaml`: Impeccable's usage-data switch is now `impeccable telemetry off`, and agent installs no longer send usage data unless you opt in (4.13.13/14 release notes; whether that covers the daily install report is unverified).

```
DESIGN.md has <!-- impeccable:design-map --> and .impeccable/design-full.md exists?
      | no                                  | yes
      v                                     v
 full text = DESIGN.md              full text = .impeccable/design-full.md
      |                                     |
      +---------------+---------------------+
                      v
   kit reads and edits the full text  --->  after an edit: offer the companion refresh once
```

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: the component list is read and written in the full text, also after a compaction. The component page reads it too. A companion-file refresh is offered after kit edits. Doctor's large-file note is explained.
- `quality-gates`: the design check at verify reads a compacted DESIGN.md.

## Impact

- `plugins/kit/scripts/design-system.mjs` (one reader for the full text, used everywhere it reads DESIGN.md).
- `plugins/kit/templates/storybook/design-md.ts` (the page's description source).
- Skills: `design-system`, `verify`, `ready`, and the routing line for registration in `plugins/kit/scripts/lanes.mjs`.
- `toolkit.yaml` (Impeccable's install note) and `plugins/kit/data/toolkit.json`.
- Tests in `tests/kit/design-system.test.mjs`, evals in `evals/design-system/`.
- Release: kit 2.6.1.
