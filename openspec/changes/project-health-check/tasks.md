## 1. Measured part (health.mjs measure)

- [ ] 1.1 Code file list shared by growth and hotspots (D4), with tests for lockfiles, binaries, the knowledge folder, `.claude/` and ignored folders left out
- [ ] 1.2 Lights (D3): tests with time, smoke, audit (off with `health.audit: false`), secrets hook, verify reports, size limit, test time budget, each pass, fail or not set with a reason. Tests for a project without npm and for limits set
- [ ] 1.3 Growth (D5) with the baseline rule (tag, 90 days, first commit) and the baseline named. Test with no tags and short history
- [ ] 1.4 Came back (D5): change commit ranges, added lines, blame at archive plus 30 days, thresholds from `health.came_back`, 60-second limit. Tests: same files but other lines does not count, most lines rewritten counts
- [ ] 1.5 Rewritten requirements (D5) from archived deltas. Test with one requirement modified 3 times
- [ ] 1.6 Hotspots and "time to refactor" (D6). Tests for the ranking and the mark
- [ ] 1.7 Same commit, same result: a test runs the measured part twice

## 2. Page (health.mjs page and visibility)

- [ ] 2.1 Page layout like the 2026-12-18 example: verdict line, lights, trends, hotspots, AI review section or "skipped", what's next. Same-day replace
- [ ] 2.2 Data comment (D2) and the comparison with the newest earlier page, "first check" without one
- [ ] 2.3 Review findings marked resolved, open or new by file and key, with the tech-debt-skill credit (D7)
- [ ] 2.4 Local by default (D8): `.gitignore` block, `health` setting, `visibility --set`. Tests for both settings
- [ ] 2.5 Read-only: a test checks `git status` shows only the page (and `.gitignore` and `.claude/kit.json` on the first local run)

## 3. AI review

- [ ] 3.1 `plugins/kit/agents/health-reviewer.md`: read-only, paths only, the line format and cap (D7)
- [ ] 3.2 Areas and token estimate in `health.mjs` (`review-plan --json`): areas over 50,000 lines, the estimate as a range. Tests for one area and for a large app

## 4. Skill and routing

- [ ] 4.1 `plugins/kit/skills/health/SKILL.md`: measure, show the estimate, ask, run the reviewer, check each claimed bug in the code, write the page, offer loose ends once (D10)
- [ ] 4.2 `next.mjs` summary line for a page older than 30 days, none without a page (D9), with tests
- [ ] 4.3 Routing block line in `lanes.mjs` for the release offer, lane map entry in `toolkit.yaml` (`npm run registry`), with the routing test
- [ ] 4.4 Eval cases in `evals/health/` (asks before the review, never runs it on a no, drops a claim that doesn't hold) and a smoke step for `measure` and `page`

## 5. Trials and docs

- [ ] 5.1 Run on this repository: the measured part matches the 2026-12-18 page (hotspots, rewritten requirements), and two AI review runs each find at least one of the two known bugs on v2.2.0. Record tokens and minutes
- [ ] 5.2 Run on a throwaway Acme copy in `../temp`: check the "came back" thresholds, blame time and the token estimate against the trial's 122k. Details in `private/`, findings about Acme in `evals/trials/`
- [ ] 5.3 Set this repo's `health` setting to commit. README skill list, permissions page (npm audit goes online, pages local by default), CHANGELOG, `plugin.json` version
