# Design

## Context

See proposal.md, Why. The by-hand page `knowledge/health/2026-12-18-ac-workbench.md` is the target output. Two trials (`evals/trials/health-check-reuse.md`) set the shape: the measured part is cheap and repeatable, tech-debt-skill's AI review found real bugs the measured part can't, and the "same files" rework rule matched 87 of 88 changes on Acme.

Existing pieces to reuse: `report.mjs` keeps reports local with a `.gitignore` block and a `.claude/kit.json` setting; `verify.mjs` stores its numbers in a JSON data comment inside the Markdown report; `loose-ends.mjs` takes an end-of-step list; `next.mjs` has summary lines; `kit:prd-reviewer` is a read-only agent given paths only; `knowledgeDir()` resolves the knowledge folder.

## Goals / Non-Goals

**Goals:** one command, one page, a measured part with no tokens, an AI review only on a yes, a comparison with the last page.

**Non-Goals:** CI, dashboards, telemetry, proving the kit's own skills (M20), docs-to-code drift (M19), fixing anything (fixes go to loose ends).

## Decisions

### D1 Script measures, skill reviews, script writes
`health.mjs measure --dir . --json` does the measured part and prints JSON. The skill runs it, offers the AI review, checks the claimed bugs, writes the review to a scratch JSON file, then `health.mjs page --dir . --measure <file> [--review <file>]` writes the page. The page is built by the script, so its layout and saved numbers don't depend on the model. Alternative: the model writes the page. Rejected: not repeatable, and the comparison needs fixed numbers.

### D2 Saved numbers in a data comment
The page ends with `<!-- kit-health {json} -->` (same pattern as verify.md): lights, trend numbers, hotspot list, review findings with ids. `page` reads the newest earlier page's comment to write "better / worse" and to mark review findings resolved, open or new (matched by file and a short key the reviewer gives). `-->` inside values is escaped as in verify.

### D3 Lights
- **Tests:** `npm test` when the script exists, with its time. When the newest passing verify report's code fingerprint matches the code now, its test result and time are reused and the page says which change it came from (decided in /kit:ready, D2: saves minutes on big apps, and the fingerprint makes reuse safe). Not set without `package.json` or the script. The test time budget compares that time with `health.test_budget_seconds`.
- **Smoke test:** an `npm run smoke` script, when present, else not set.
- **Dependency audit:** `npm audit --omit=dev --json` when there's a lockfile. Fail on high or critical. It sends the dependency list to the npm registry, as `npm install` does: the page says so, and `health.audit: false` turns it off. On by default (decided in /kit:ready, D1): it finds known holes in dependencies, and the page is clear that it went online. No other light uses the network.
- **Secrets hook:** pass when the commit hook (`core.hooksPath` or `.git/hooks/pre-commit`) runs gitleaks, else not set. Never fail: the kit doesn't install it.
- **Verify reports:** archived changes with a passing or overridden `verify.md`, out of all archived ones. Fail when one archived in the last 90 days has none. Overrides are listed.
- **Size limit:** `health.max_lines` per code file. Not set without it.
Tests, smoke and audit are outside "same commit, same result" (they run real tools); the page says when they ran.

### D4 What counts as code
Tracked files, without lockfiles, images and other binaries, `openspec/`, the knowledge folder, `.claude/`, and generated folders already in `.gitignore`. Shared with growth and hotspots. Test files count as code in growth (they change and rot too), but are left out of the hotspot ranking: they change along with the code they test, and in the first trial they took 2 of the 5 places (decided at verify).

### D5 Trends
- **Growth:** lines of code at the baseline commit (last tag, else 90 days ago, else the first commit) and now, plus skill and instruction text (`CLAUDE.md`, `AGENTS.md`, `.claude/skills`) separately, since that text costs tokens every session.
- **Came back:** for each change archived in the last 120 days, its commits are those from the first commit of its change folder to its archive commit. Its added lines come from `git diff -U0` over that range, code files only. At the last commit within 30 days after the archive, `git blame` on those files counts how many of its lines are still attributed to its own commits. It came back when 25% or more of its added lines (and at least 10) were rewritten or removed. Thresholds are assumptions, checked in the Acme trial task and tunable in `health.came_back`. Commit messages are never read.
- **Rewritten requirements:** the number of archived changes whose delta has the requirement under `MODIFIED`, per capability. 3 or more is listed.
- **Baseline and repeatability (verify):** growth starts at the newest release tag whose code differs from now, since a tag on the last commit would always read zero. When every tag has the same code, the page still names the newest tag and says no code changed since. "Came back" stops at 60 seconds and then shows "not measured", never a partial count, so two runs on one commit agree. It only checks commits that hold the change.

### D6 Hotspots
Commits in the last 90 days per code file, times its current lines. Top 5. "Time to refactor" when the file is in a came-back change's added lines and an active change's `tasks.md` or `design.md` names its path or file name.

### D7 AI review
- **Agent:** `kit:health-reviewer`, read-only (Read, Grep, Glob), given paths only: the hotspots and the "checks the project relies on" (kit hooks in `.claude/`, the project's own test setup and CI files, files the measured part names). It returns lines `file:line | refactor now|watch|leave alone|bug|quick win|fine | what | key`, capped at 15.
- **Areas:** over 50,000 lines of code, one agent per top-level folder under the source root that holds at least 10% of the code, the rest together. Up to 5 agents.
- **Estimate:** characters of the files given to each agent divided by 4, times 2 for the agent's own reading and reasoning, summed, rounded up to the nearest 10k. Shown as a range ("about 60k to 120k tokens"). This is an assumption to check against the trials (122k for Acme's run).
- **Checking claims:** the skill reads the cited lines for every `bug` before passing it to `page`. Unconfirmed claims are dropped and counted on the page ("2 claims didn't hold").
- **Credit:** the review section names tech-debt-skill (MIT, github.com/ksimback/tech-debt-skill) for quick wins, "looks bad but is fine" and resolved/new marks. No text is copied from it.

### D8 Local by default
`.claude/kit.json` `health.pages: "local" | "commit"`. All health settings sit in one `health` object: `pages`, `audit`, `max_lines`, `test_budget_seconds`, `came_back: { share, min_lines }`. On the first page with no setting, save `local` and add `# kit: health pages kept local` plus `<knowledge>/health/` to `.gitignore`, like reports. `health.mjs visibility --set commit|local` switches, and says when pages are already tracked. This repo sets `commit`, since its health page is already committed.

### D12 Knowledge folder inside the project
`knowledge_dir` is used only when it points inside the project and isn't its root. Otherwise `knowledge/` is used, so pages, notes and `.gitignore` lines always agree (code review at verify).

### D13 Bugs fixed from the first health review
Five kit bugs found by the first health review were fixed in this change, on the user's word: re-sync settings, `git mv` past the archive gate, verify's starting point on main and on merged branches, the docs and reports pages following `knowledge_dir`, and the PRD parts folder. The new behaviors are scenarios in quality-gates and project-starter. The review's nine smaller items were fixed at verify too, on the user's word, instead of going to loose ends. The one that changes what users see: in `/kit:verify`, a changed test file now covers only the source files it names, so one edited test no longer hides every "no test" hint (quality-gates scenario).

### D11 Not a git repository
Without git, the page has the warning lights only, and trends and hotspots say they need git (decided in /kit:ready, D3). Better a partial page than none.

### D9 Next and release
`next.mjs` adds one summary line when the newest page under `<knowledge>/health/` is more than 30 days old, never when there's none. The routing block (`lanes.mjs`) gets one line: offer `/kit:health` once before tagging a release.

### D10 Loose ends
After the page, the skill collects "refactor now", confirmed bugs and failing lights into one list and offers it once to `/kit:loose-ends` (kind `debt`, origin `review`).

## Risks / Trade-offs

- **The "came back" thresholds are guesses** (25%, 10 lines). Mitigation: the Acme trial task measures them, and the page calls it a signal.
- **Blame is slow on big repositories.** Limited to changes archived in the last 120 days and their files. If it takes over 60 seconds, the trend shows "not measured (too slow)" instead of blocking. Measured in the Acme trial.
- **AI reviews vary.** Only the measured part is compared over time. Review findings match by key, which can miss a finding that was reworded.
- **The token estimate is rough.** It's shown as a range, and the trial checks it.
- **`npm test` can be slow or need services.** It runs with the verify time limit, and a failure to start shows as fail with the error, never a crash.

## Open Questions

None that change what gets built. The thresholds in D5 and D7 are checked by the trial task.

## Safeguards

Written by `/kit:ready` (`ready.mjs safeguards`) on 2026-12-18. Re-run the readiness check to change it.

| Dimension | Rating | Why |
|---|---|---|
| Reach | medium | Two specs (project-health new, skill-routing) and shared modules: next.mjs (every /kit:next answer) and lanes.mjs (the routing block written into each project's CLAUDE.md, additive) |
| Undo | low | Reverting the commits removes it; at run time it writes only the page, .gitignore and .claude/kit.json, like reports |
| Safety | low | No secrets, permissions or blocking hooks; runs the project's tests and npm audit (dependency list to npm, approved as on by default) |

- **Recommended:** scenario-to-test check, worktree for the build, review against the spec
- **Chosen:** scenario-to-test check, worktree for the build, review against the spec

<!-- kit-safeguards-data {"date":"2026-12-18","ratings":{"reach":{"level":"medium","why":"Two specs (project-health new, skill-routing) and shared modules: next.mjs (every /kit:next answer) and lanes.mjs (the routing block written into each project's CLAUDE.md, additive)"},"undo":{"level":"low","why":"Reverting the commits removes it; at run time it writes only the page, .gitignore and .claude/kit.json, like reports"},"safety":{"level":"low","why":"No secrets, permissions or blocking hooks; runs the project's tests and npm audit (dependency list to npm, approved as on by default)"}},"recommended":["scenario-check","worktree","spec-review"],"chosen":["scenario-check","worktree","spec-review"]} -->
