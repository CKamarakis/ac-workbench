# Design

## Context

See proposal.md for the why. Facts that shape the approach, from Impeccable's source at skill-v4.13.20 (`crates/context/src/design_compact.rs`, `design_lookup.rs`, `design_map.rs`, `staleness_notice.rs`) and the trial copy in `../temp/impeccable-41320-trial`:
- A compacted DESIGN.md holds `<!-- impeccable:design-map -->`. `design-lookup` then reads the sections from `.impeccable/design-full.md`, and the kit should do the same.
- `design-compact --write` never writes over an existing `design-full.md`, so compacting again means moving that file aside first.
- The map keeps at most 8 paths, and only ones that exist on disk. The kit's `` `@src/...` `` lines fail that check, so none survive.
- The companion file carries `designMdFingerprint` (SHA-256 of DESIGN.md, CRLF to LF). Only `impeccable design-sidecar stamp` updates it, and Impeccable's docs say never to stamp just to clear the warning.
- The once-a-week note shows each finding at most once every 7 days, as one line. The only off switch is `"stalenessCheck": false`, and it silences every note.
- Every kit read of DESIGN.md goes through `check()` in `design-system.mjs`, plus `keptApart` in `shortlist()`. `lookup()` already calls Impeccable's `design-lookup`, which handles a compacted file.

## Goals / Non-Goals

**Goals:**
- Nothing in the kit breaks or passes empty after a compaction.
- The companion file stops being reported stale after kit edits, through Impeccable's own refresh, on the user's yes.

**Non-Goals:**
- Compacting, restoring or reformatting DESIGN.md.
- Changing the kit's `@` file-reference format. The map keeps only 8 paths, so a new format wouldn't help.
- Silencing Impeccable's notes. An upstream issue asks for a per-project way to decline the compaction.

## Decisions

### D1: One reader for the full text
`designSource(dir)` returns `{ file, text, compacted, missingFull }`.
- `compacted` is true when DESIGN.md holds the map marker and `.impeccable/design-full.md` exists. In that case `file` is the full file.
- `check()`, `shortlist()` and the commands that build on them use it.
- File references stay relative to the project folder, where DESIGN.md is, so a stale check of `design-full.md` resolves paths from there, not from `.impeccable/`.
- Alternative: read the map and fall back per command. Rejected, because each command would need its own fallback and one would be missed.

### D2: Detected the way Impeccable detects it
The marker plus the file, the same test as `design_lookup.rs`.
- A marker without the file: read DESIGN.md and name the missing file (scenario "Map without its full text").
- Alternative: look for the `Full:` line. Rejected, because it's prose that Impeccable may reword.

### D3: The linter still runs on DESIGN.md
The map keeps the frontmatter verbatim, and the linter checks tokens and broken references there. Run it on the full file when compacted? No: Google's linter reads one DESIGN.md, and the full file sits in a dot folder. Checked on the compacted Acme copy: on the map, 0 errors and 0 broken references. On `design-full.md` inside `.impeccable/`, 33 broken references, because it resolves paths from that folder. So linting the full file would report false problems.

### D4: The page reads the full text at build time
`design-md.ts` reads `../DESIGN.md` and `../.impeccable/design-full.md` with two `import.meta.glob` calls (`?raw`, `eager: true`), so a missing file doesn't fail the build. When DESIGN.md holds the map marker and the full file was found, the page uses the full file.
- One pattern per glob. With both paths in one list, Vite 8.3.5 left out the file in the dot folder, and the page showed missing-section notes (seen on a Storybook build).
- No `?raw` import, so the kit no longer ships `raw.d.ts`. Its `*?raw` declaration clashed with Vite's own (`Duplicate identifier 'src'`) whenever a project loaded Vite's types, and even matching Vite's name didn't help. The glob lines have their type check turned off instead, since declaring `import.meta.glob` clashes with Vite's types too (TS2717).
- **Pages from kit 2.6.0** (verify C1): `page-files` never overwrites, so an older page would keep a helper that can't read a compacted DESIGN.md. It now replaces a helper that is exactly the kit's 2.6.0 file (matched by a SHA-256 of its text), removes 2.6.0's unedited `raw.d.ts`, and names a helper that was edited, so the skill asks before replacing it.
- Checked: Vite 8.3.5's glob reads `.impeccable/design-full.md`, and a missing file gives an empty result, not a build error (probe in `../temp`). A Storybook build of a compacted copy of Acme shows the Buttons section from the full file.
- The glob line has its type check turned off. Declaring `import.meta.glob` in `raw.d.ts` clashes with Vite's own types when a project loads them (TS2717), so the kit doesn't declare it.

### D5: Refresh offered, never stamped
The offer is a line in each skill that edits DESIGN.md, at the end of the step, once.
- The skills that edit DESIGN.md are design-system, ready (Reuse answers go to the change, not DESIGN.md, so ready only edits through Local on purpose at verify), verify, and the routing line for registration while building.
- `/impeccable document` asks refresh, overwrite or merge itself, and its guide covers a companion-only refresh.
- Alternative: run `design-sidecar stamp` after kit edits. Rejected, because Impeccable says not to, and the companion file's component snippets really would be out of date.
- Checked: `/impeccable document`, asked for the companion file only, left DESIGN.md and `design-full.md` unchanged. It ran `design-sidecar stamp` itself at the end of its review, and doctor then found no drift.
- Once compacted, the fingerprint covers the map, so kit edits to the full file don't trip doctor. But the companion file's component snippets still fall behind, so the offer stays.

### D6: The large-file note explained once per step
A line in design-system and verify, and the routing block, for when doctor's output or the weekly note names `design-md-sprawl`. It never turns off `stalenessCheck`, which would also hide the useful notes.

## Risks / Trade-offs

- [Impeccable changes the marker or the file name] → The reader keeps both strings in one place, and the tool review re-runs the trial copy on a major version.
- [Edits land in `design-full.md`, and Impeccable's map lists old component names] → The kit says so once. Impeccable's `design-lookup` still finds new entries, because it reads the full file.
- [Vite glob and dot folders (D4)] → Verified in the trial, with the fallback ready.
- [Refresh offers get repetitive] → Once per step, and only when the companion file exists.

## Migration Plan

Nothing to migrate. Projects that aren't compacted read exactly as before. Rollback is reverting the commits.
