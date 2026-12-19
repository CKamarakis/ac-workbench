---
name: docs
description: Build or refresh this project's docs page (knowledge/docs/index.html) - what's built, why, and what's undecided - from its OpenSpec specs, archived changes and decision records, after drafting the missing or stale notes it needs (per sub-feature "how it works" and "why", a foundation card for a cross-cutting technical choice, the tools inventory) and confirming each with the user. Use when the user asks for the docs page, wants to see what's built, asks to update or rebuild the docs, add a foundation card or the tools inventory, or when /kit:next says the docs page is out of date.
---

# Kit docs

Optional, per project: worth it once a project grows beyond a day or two. It can start at any point; on a project already under way it drafts from the existing specs and archived changes.

One page per project: products › sub-features, their behaviors as Given/When/Then user stories, the "why" where a decision has depth, foundation cards, a tools inventory, history, and open decisions shown as undecided. The page is rebuilt from sources by a script, at no token cost; this skill only drafts the curated notes the specs don't hold.

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs" scan --dir . --json
node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs" build --dir .
```

## Steps

1. **Scan:** `docs.mjs scan --dir . --json`. It lists notes that are missing or stale, notes without a first-time-reader intro (`notes.noIntro`: no `title:` or no In short), tools in `package.json` that the inventory doesn't cover (and inventory tools that are gone), the foundation cards found, and whether the page is older than the newest archive.
   - **One feature only:** when the user asks for the docs of one feature, add `--spec <prefix>` (e.g. `--spec canvas` covers `canvas/stickies` and `canvas-board`). That scan leaves out the tools inventory, and `build` still rebuilds the whole page.
2. **Nothing to draft** (no missing, stale or intro-less notes, no unlisted or gone tools): run `build` and say in one line that the page is rebuilt. Ask nothing.
2b. **A big batch: one yes, drafted in parallel** (spec: living-docs "One yes for a big batch"). With more than 3 items to draft (typical on a project's first run, when it has history), don't ask per draft:
   - List the items in your message, one line each with its kind and the path it will be written to. Then ask **once** with **AskUserQuestion**: "Write all N (Recommended)", "One by one" (steps 3-6 as below), "Not now".
   - **Write all:** draft in parallel with the **Agent** tool, in two rounds, all agents of a round dispatched in one message:
     1. **One agent per capability.** Give it the paths from step 3 for that capability and the note format from step 4. It writes `knowledge/docs/<path>.md`. It returns the card candidates it found (title, the decisions behind it, the capabilities it affects) and the tools it saw.
     2. **One agent per card**, after merging duplicate candidates. Give it the card format and its sources. It writes the card. The tools inventory is one more agent in this round.
     Without the Agent tool, draft the same items one after another. Either way, the rules below still hold (no invented reasons).
   - Then **build** (step 7) and report: what was written, one line per file, and "Review them on the page or with `git diff`; edit or delete any you don't want. Nothing is committed."
   - Steps 5-6 (a question per draft) apply to "One by one" and to batches of 3 or fewer.
3. **Read the sources** for each item: the capability's `openspec/specs/<path>/spec.md`, the archived changes that touched it (`openspec/changes/archive/*/specs/<path>/`, their `proposal.md` and `design.md`), and its existing note when stale.
4. **Draft**, in these formats, written for the user, not for engineers:
   - **Capability note** `knowledge/docs/<path>.md`. It opens with an intro for someone who sees the capability for the first time (spec: living-docs "Capability intro for a first-time reader"). For a note in `notes.noIntro`, draft only the missing intro parts and keep the rest of the note as it is:
     ```markdown
     ---
     title: <a plain name for what it does, e.g. "Checks before closing a change">
     ---

     ## In short
     <one or two sentences: what it does for the user>

     ## You use it when
     - <the moment or the question that brings someone here>

     ## Key points
     - <2-4 things worth knowing: what blocks, what's automatic, a limit>

     ## How it works, roughly
     <2-4 lines, only when it matters: an approach, a size, a limit>

     ## Why

     - **<requirement name exactly as in spec.md>**: <the reason, one or two lines>. [[<card-slug>]] when a card explains it.
     ```
     A "why" entry only for a decision with depth: it trades something, shapes more than one behavior, or would surprise someone later. Small or preference choices (a colour, a label, a default someone simply liked) get none. An empty Why section is fine.
   - **Tools inventory** `knowledge/docs/tools.md`, grouped by purpose; one tool may be many packages:
     ```markdown
     ## <purpose group>

     ### <tool>
     - packages: <pkg>, <pkg>
     - for: <what it's for>
     - used by: <spec paths>
     - added by: <change>
     - dev: yes|no
     ```
     Fill a line only from a source: `for:` from the package's own description or how the code uses it, `used by:` from specs or code that import it, `added by:` from a proposal, design or decision that names it. Leave out any line the sources don't give, since every line but `packages:` is optional. A `for:` line you can only guess from the package name ends in `(unverified)`, so the user knows to check it.
   - **Foundation card** `knowledge/foundations/<slug>.md` (app-wide) or `knowledge/foundations/<product>/<slug>.md`, for a technical choice that shapes more than one sub-feature or trades a limit for a gain:
     ```markdown
     ---
     title: <plain-language claim, e.g. "Canvas draws on a canvas">
     status: current
     ---

     ## In short
     ## Why (evidence)
     ## Gives you
     ## Limits you
     ## Revisit if
     ## Affects
     ## History
     ```
     A card that a newer choice replaces stays: set `status: replaced` and `replaced_by: <slug>`, and add a History line.
5. **Show the list first:** "N drafts for you", one line each with its kind and the path it will be written to. Then ask with the **AskUserQuestion** tool, up to 4 per call, calls back to back until all are asked. Options: **Yes** (write it), **Change** (the user says what; redraft and ask again), **Skip**. **Show every draft in full in your message first**, numbered, each with its path; the question then names the draft by its number. Never put draft text in an option preview: the preview box cuts long text off, and the user can't approve what they can't see.
6. **Write only the yeses.** A skipped item writes nothing and comes back in the next scan.
7. **Build:** `docs.mjs build --dir .`. Report in one line: what was written, the page counts, any warnings. A warning that a Why entry matches no requirement means the requirement was renamed or removed. Offer to rename the entry to match, or to remove it.

## Rules

- Never edit specs, archived changes or `decisions.md`; the page shows them as they are.
- Never write a file the user hasn't said yes to: a yes per draft, or the one "Write all" for a big batch.
- Don't invent reasons. If the sources don't say why, leave the why out.
- Don't commit. During an archive, the archive step decides whether the page goes into the archive commit.
