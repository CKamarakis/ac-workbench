# Impeccable 4.13.20 trial: a compacted DESIGN.md and the companion file (2026-12-22)

On copies of Acme in `../temp`, with a DESIGN.md the kit wrote (22 component entries, about 21 KB), for change `impeccable-design-md`. Impeccable went from 4.13.16 in the copy (4.13.2 reviewed by the kit) to 4.13.20 with `npx -y impeccable update -y --project`.

## What doctor reported after the update

- `design-md-sprawl` (needs a command): DESIGN.md is 20855 bytes. It suggests `impeccable design-compact`, written only with `--write` once the person agrees.
- `design-sidecar-stale` (worth saying): DESIGN.md was edited after `.impeccable/design.json` was made. The kit's own edits cause it.
- This repo's DESIGN.md got the same two notes on the same update.

## Before the fix (kit 2.6.0)

- `design-compact --write` moved the full text to `.impeccable/design-full.md` and left a 5.9 KB map with the marker `<!-- impeccable:design-map -->`. The map kept 0 of the 22 `` `@src/...` `` lines (it keeps at most 8 paths that exist on disk, and the `@` prefix fails that check).
- `design-system.mjs status`: 0 component entries, "usable for reuse first: no". `check`: 0 entries, "no stale references". So reuse first would offer the first run again, and the design check would pass with nothing to check.
- `lookup` kept working: it calls Impeccable's own `design-lookup`, which reads the full file once compacted.

## After the fix

- `status` and `check`: 22 entries, "DESIGN.md compacted: full text in .impeccable/design-full.md", usable for reuse first. `shortlist` and `stories` read the full text too.
- **Linter:** Google's `design.md lint` on the map gives 0 errors and 0 broken references. Run on `design-full.md` inside `.impeccable/`, it gives 33 broken references, because it resolves paths from that folder. So the kit lints DESIGN.md only.
- **Component page:** a Storybook build of a compacted copy (Storybook 11.0.7, Vite 8.3.5) shows the Buttons section from `design-full.md`. A small Vite probe showed the glob reads a file in a dot folder, and a missing file gives an empty result, not a build error.
- **Types:** declaring `import.meta.glob` clashes with Vite's own types (TS2717) when a project loads them, so the glob lines have their type check turned off instead. The kit's older `*?raw` declaration in `raw.d.ts` clashed with Vite's too (`Duplicate identifier 'src'`, even with Vite's own name), so the page now reads DESIGN.md through the glob as well and `raw.d.ts` is gone. Type-checked clean with and without Vite's types.
- **One pattern per glob:** with both paths in one `import.meta.glob` list, Vite left out the file in `.impeccable/` and the page showed missing-section notes. Two globs fixed it (second Storybook build).
- **A page from kit 2.6.0:** with the 2.6.0 helpers put back, `page-files` replaced both, removed `raw.d.ts`, and the Storybook build showed the Buttons section.
- **Companion refresh:** a headless `/impeccable document`, asked for the companion file only, updated `.impeccable/design.json` and left DESIGN.md and `design-full.md` byte for byte the same. Impeccable ran `design-sidecar stamp` itself at the end of its review. Doctor then said "No drift found". It took 13 turns, about 630k cached tokens read, 71k written to cache and 6.5k output tokens.

## The skill on a compacted copy (headless, kit on this branch)

Two `/kit:design-system` runs, scoped to registering one new component (StatusChip), with doctor's `design-md-sprawl` named in the prompt.
- **With `.impeccable/design.json`:** the entry went into `.impeccable/design-full.md` and DESIGN.md stayed byte for byte the same. It said once that Impeccable's short map won't list the component until it's compacted again, explained the large-file note without compacting, and ended by offering the companion refresh. It didn't stamp. 8 turns, about 330k cached tokens read, 2.2k output.
- **Without it:** the same, with no refresh offered, and it said why. 10 turns, about 330k cached tokens read, 2.3k output.

## Notes for the kit

- Once compacted, the fingerprint covers the map, not `design-full.md`. Kit edits to the full file then don't trip doctor's note, but the companion file's component snippets still fall behind, so the kit still offers the refresh after its edits.
- The weekly boot note shows each finding at most once every 7 days, as one line. The only off switch, `"stalenessCheck": false`, silences every note, so the kit never sets it. A per-project way to decline the compaction would need Impeccable to add one.
