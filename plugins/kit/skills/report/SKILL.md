---
name: report
description: Draft a short or detailed report of one OpenSpec change - what was built, why, what the user should know, what's still open, how it was checked, and in detailed mode the decisions, what differed from the plan, review findings and loose ends - in the chat first, from the change's own files and git history. Works on active (verified) and archived changes. Writes report.md and rebuilds the reports page only when the user says keep. Use when the user asks for a report, a summary or a recap of a change, wants to read what was built before archiving, or asks what an archived change did.
---

# Kit report

A report of one change, for the user to read and push back on. **It is drafted in your message first and nothing is written** until the user says keep. A report is never required: "just archive" works as before, and no step should remind the user to make one.

```
/kit:report [short|detailed] [<change>]
      |
 report.mjs facts   (counts, verify, findings, decisions, commits: no tokens)
      |
 draft in the message --- "change X" ---> redraft (or hand off if the work is wrong)
      |
      +--- "keep" ---> <change folder>/report.md ---> report.mjs build (the page)
      +--- moves on ---> nothing written
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/report.mjs" facts --dir . --change <name> --json
node "${CLAUDE_PLUGIN_ROOT}/scripts/report.mjs" keep --dir . --change <name> --file <draft.md> [--replace] [--reports commit|local]
node "${CLAUDE_PLUGIN_ROOT}/scripts/report.mjs" build --dir .
```

## Steps

1. **Pick the change.** The one the user names (an archived one by its name, with or without the date). Otherwise the only active change. With two or more active changes and none named, ask which one with **AskUserQuestion** and draft nothing until they answer. The mode is `short` unless the user says `detailed`.
2. **Facts:** `report.mjs facts --dir . --change <name> --json`.
   - **`reportable: false`** (an active change whose verify hasn't passed and wasn't overridden): draft nothing. Say why in one line, from `verify.result`: "isn't verified yet" for `missing`, or "its verify report is `fail`" (name the failing items if you read them). Then name `/kit:verify`. A report describes finished work.
   - An archived change is always reportable.
3. **Read the sources** the facts list (`sources`): `proposal.md`, `design.md`, `tasks.md`, the delta specs, and the decision and verify records. The facts already hold the counts, the verify result, every finding with its outcome, the decisions with their answers, and the commits. Use them as they are and don't recount.
4. **Draft** in your message, in this order, with these exact headings (the page reads them):

   ```markdown
   ---
   change: <change name, no date>
   date: <today, YYYY-MM-DD>
   mode: short|detailed
   categories: <counted ones from facts.counted>, <suggested ones>
   ---
   # <a plain title, e.g. "Test runs stop after 15 minutes">

   ## What
   ## Why
   ## You should know
   ## Still open
   ## How it was checked
   ## Capabilities
   ```
   Detailed mode adds, after those:
   ```markdown
   ## Decisions
   | Picked | Instead of | Downside |
   ## Different from the plan
   ## Review findings
   | Source | Finding | Outcome |
   ## Loose ends
   ```
   - **What** and **Why**: one or two lines each, for someone who wasn't there.
   - **You should know**: one or two points. First anything that differs from what the user asked for or would expect, such as a behavior added at verify that the proposal didn't plan (look in `design.md` decisions added after the plan, the docs sync, and the findings). Then the one thing most likely to surprise them later.
   - **Still open**: open or Later decisions, unticked tasks, findings kept on purpose. "Nothing." when there is none.
   - **How it was checked**: one line from the verify facts (tests, the reviews that ran, the user's OK).
   - **Capabilities**: the spec names from `facts.capabilities`, or "None: this change touched no spec." when `skipSpecs` is true or there are none.
   - **Decisions**: one row per decision (from `decisions.md` and the design's Decisions). The downside is what the choice costs, taken from the files. If the files don't say, write "not recorded".
   - **Review findings**: one row per finding in `facts.verify.findings` with its outcome. "None recorded." when there are none.
   - A detailed section with nothing in it says so in one line ("None.", "None recorded.").
   - **Missing sources**: when `facts.missing` names files (an older change often has no `decisions.md` or `verify.md`), add one line at the end of the draft, e.g. "No decision record from /kit:ready for this change." Never fill a section by guessing what a missing file would have said.
   - **Categories:** the counted ones (`facts.counted`: Added, Changed, Removed, Renamed) always go in. Suggest the ones that fit from this fixed list only: Feature, Fix, Migration, Breaking, Tool update, Security, Docs. Say under the draft which ones you suggested, so the user can confirm or change them.
   - Write it like a good human copywriter: plain words, short sentences, no semicolons, no jargon the user didn't use.
5. **After the draft**, end with one line: "Say keep to save it, tell me what to change, or move on."
   - **A change to the report** (a point is wrong, too long, missing): redraft the whole report and show it again. Still write nothing.
   - **The work itself is wrong** (a behavior, not the wording): change no code and no plan. Name the step that fixes it: `/openspec-update-change` when the plan should change, `/openspec-apply-change` when the code should. Offer to redraft the report after.
   - **Moves on, or says "just archive"**: write nothing and say nothing more about the report.
6. **Keep:**
   1. Confirm the suggested categories first, unless the user already did. Only confirmed ones are written. If the user corrects one (e.g. "it's a Fix, not a Feature"), use theirs.
   2. Write the final draft, front block included, to a file in your scratchpad (never in the project).
   3. If `facts.report` is set, a report is already kept: ask with **AskUserQuestion** whether to replace it ("Replace it", "Keep the old one"). Run `keep` with `--replace` only on a yes.
   4. `report.mjs keep --dir . --change <name> --file <scratchpad file> [--replace]`. It checks the draft the way the page will read it: the front block, every section of the mode in order, the counted categories exactly as `facts.counted`, and for an active change a passing or overridden verify. If it refuses, fix the draft (or say why the change can't be reported yet) and run it again.
      - **First report in the project** (keep refuses with "first report in this project: the repo is public|private|unknown"): ask once with **AskUserQuestion**: "This repo is <public / private / of unknown visibility>. Commit reports with the project, or keep them local?" Say what public means: anyone can read a committed report. Options "Commit them" and "Keep them local" (local: gitignored, and the docs page shows no Reports tab, and they go to `knowledge/reports/index.html` on this machine only). Then run keep again with `--reports commit|local`. It saves the answer in `.claude/kit.json`, so never ask again.
      - **Local, with reports already in git** (keep prints "already in git"): name them, say they stay in the git history and on the remote, and offer once to stop tracking them. On a yes: `git rm --cached <each file>` (the files stay on disk). On a no, leave them.
      - **The user changes their mind later:** `report.mjs reports --dir . --set commit|local`, on their word.
   5. `report.mjs build --dir .` and pass on what it prints in one line: the docs page when the project has `knowledge/docs/`, else `knowledge/reports/index.html` (with local reports: both).

**Rebuild the page only.** When the user asks to rebuild the reports page (for example `/kit:next` says it's older than the last archive), run `report.mjs build --dir .` and pass on its line. Draft nothing.

## Rules

- Never write `report.md` or any other file before the user says keep, and never edit another file of the change.
- Never commit and never archive. "Report then archive" runs through `/kit:next`, each step with its own rules.
- Never invent content for a missing source. Name what was missing instead.
- Category names come only from the two fixed lists.
- Don't suggest a report at the end of other steps. The user asks for one.
