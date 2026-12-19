---
name: health
description: Check the condition of the whole project and write one dated page (knowledge/health/<date>.md) - warning lights (tests, smoke test, dependency audit, secrets hook, verify reports, size limit, test time budget), trends from git (growth, changes that came back, requirements that keep being rewritten), the top 5 hotspots and when it's time to refactor, then, only on a yes after a token estimate, an AI review of the hotspots that checks every claimed bug in the code. Compares with the last page and offers the fixes as loose ends. Use when the user asks how healthy the project is, whether it's time to refactor, what's getting worse, for a code health check or tech debt review, before a release, or when /kit:next says a health check is due.
---

# Kit health

One page about the condition of the whole project: what's green, what's getting worse, and the few things worth fixing now. The measured part uses git and the project's files, no AI. The AI review runs only on a yes. Nothing is collected or sent anywhere, except `npm audit` (it sends the dependency list to npm, like `npm install`).

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/health.mjs" <command> --dir . [--json]
```
If it prints `error:`, show it and stop.

## Steps

1. **Measure:** `health.mjs measure --dir . --json > <scratch>/health-measure.json`. Your scratch folder, never the project. It runs the tests (or reuses the last passing `/kit:verify` when the code hasn't changed since), the smoke test and `npm audit`, so it can take a few minutes: run it in the background (`run_in_background`) and wait. Tell the user in one line what it's doing.
2. **Show the measured part** in a few lines: failing lights first, then the hotspots, and "time to refactor" marks.
3. **Offer the AI review.** `health.mjs review-plan --dir . --measure <scratch>/health-measure.json --json` gives the agents, their files and a token range. Ask with **AskUserQuestion**: "Run the AI review? <N> agent(s) read <files>, about <low> to <high> tokens." with "Yes" and "No". Never run it without the yes.
   - **No:** write `{"skipped": true, "reason": "you said no"}` to `<scratch>/health-review.json` and go to step 6.
4. **Run the review.** One `kit:health-reviewer` agent per area from the plan, all at once in one message. Give each only the project folder, its area name and its file paths. Never a summary of the chat or the measure. Save each answer to a scratch file, and read it with `health.mjs parse-review --from <file>`.
   - An answer with no readable line and not `Nothing worth raising.` is a failed review: say so, and offer one retry for that area. Never pass a failed review off as clean.
5. **Check every `bug` in the code** before it reaches the page. Read the cited lines and what they call. Keep it only when you can see the problem yourself. Drop it otherwise and count it. Other verdicts are kept as given. Then write `<scratch>/health-review.json`:
   ```json
   {"agents": 2, "tokens": 84000, "dropped": 1, "findings": [{"file": "src/a.ts", "line": 86, "verdict": "bug", "what": "...", "key": "lock not reread"}]}
   ```
   `tokens` is what the agents reported using, else the plan's low estimate.
6. **Write the page:** `health.mjs page --dir . --measure <scratch>/health-measure.json --review <scratch>/health-review.json`. It replaces today's page, compares with the last one, and on the first page keeps health pages out of git (`.gitignore`, and `"health": {"pages": "local"}` in `.claude/kit.json`). Say so when it prints it, and that `health.mjs visibility --dir . --set commit` commits them instead.
7. **Show the result:** the page's path, its verdict line, what got better or worse, and its "What's next" list. Keep it to a few lines.
8. **Loose ends, once:** offer the page's "What's next" items as one numbered list for `/kit:loose-ends` (kind `debt`, origin `review`). Add only the ones the user picks. Ask nothing when the list is empty.

## Settings (`.claude/kit.json`, all optional)

```json
{"health": {"pages": "local", "audit": true, "max_lines": 800, "test_budget_seconds": 180, "came_back": {"share": 0.25, "min_lines": 10}}}
```
A light whose limit isn't set shows "not set", never fail. Offer to set a limit only when the user asks about one.

## Rules

- Change nothing in the project except the page (and on the first page, `.gitignore` and `.claude/kit.json`).
- Never fix code here. Fixes go to loose ends, on a yes.
- Never run the AI review without the yes, and never send the code anywhere but the reviewer agents.
- Don't commit.
