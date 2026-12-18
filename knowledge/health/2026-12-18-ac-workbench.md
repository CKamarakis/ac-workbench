---
title: Health check, ac-workbench
date: 2026-12-18
version: 2.2.0 (cf12197)
how: by hand. Trends from git and the kit's own files, one AI review of the top 5 hotspots (read-only agent), checks spot-tested by hand
explore: explore/project-health.md
---

# Health check, ac-workbench (2026-12-18)

**Overall: green, with two small bugs to fix and one shape to watch.** Nothing needs a big rewrite.

## Warning lights (pass or fail)

| Light | State | Evidence |
|---|---|---|
| Tests | green | `npm test`: 899 pass, 0 fail |
| Smoke test (whole kit, end to end) | green | 76 steps, passed on cf12197 (Windows, OpenSpec 2.4.1) |
| Dependencies | green | `npm audit --omit=dev`: 0 vulnerabilities (one dependency, `yaml`) |
| Secrets | green | gitleaks and the private-words hook run on every commit |
| Verify on every change | green | 38 of 45 archived changes have a verify report, 0 overrides |
| Size limits | not set | no limit per script or per skill yet (see Trends) |
| Test time budget | not set | `npm test` takes about 120 s on this machine |

## Trends (from git, last 90 days, nothing collected)

| Signal | Reading | Meaning |
|---|---|---|
| Growth | script lines 5,882 (v1.0.0-rc.1, Oct 21) -> 7,938 (v2.1.2) -> 8,410 (v2.2.0). Skill text 894 -> 1,220 lines | steady growth. Skill text is read by the model every run, so it is a token cost |
| Rework after release | about 3 of 45 changes needed work after archive (verify time limit, rc fixes to status, reports kept local by default) | low. Measured by matching change names in commit messages: rough |
| "Fix" commits | 30 of 119 commits (25%) | mostly the review loop catching issues before merge, not bugs after release (AI review agrees) |
| Decisions that keep changing | 14 requirements rewritten 3+ times. "Next-step suggestion" 7 times, "Facts from their owners" and "Next-step suggestion uses PRD status" 5 each | the kit's routing and status are still settling. Expected while features land, a warning if it continues after v1 |

## Hotspots (changed most x biggest)

| File | Commits | Lines | Fix commits | Verdict |
|---|---|---|---|---|
| knowledge.mjs | 8 | 766 | 4 | watch: four jobs in one file. Move the PRD logic out next time a PRD feature lands |
| start-plan.mjs | 9 | 586 | 5 | leave: careful YAML edits, well tested |
| verify.mjs | 7 | 706 | 4 | **fix now (small)**: re-run rebuilds its saved state field by field, so a new field someone forgets is silently wiped |
| next.mjs | 10 | 465 | 7 | **fix now (small)**: a missing OpenSpec program is reported as "not set up". Then move its wiring into one function (medium) |
| docs.mjs | 8 | 530 | 3 | leave: one small cleanup (use the shared frontmatter reader) |

## Shared problems (same code written several times)

- Archive folder names are stripped of their date in 7 places, and frontmatter is parsed 3 different ways. One shared helper each.
- OpenSpec's JSON output is found 2 ways, and `.claude/kit.json` is read in 11 scripts. Low risk, cheap to share.

## Over- and under-engineering

- **Over:** little. The careful YAML editing and the strict frontmatter parser look heavy but refuse to guess, which is right.
- **Under:** the two bugs above, a section heading inside a code block could cut a PRD section short (low risk), and a broken `kit.json` would be planned as new (unverified).
- **Can't judge yet:** which skills people actually use. That needs local usage records, not collected today.

## What's next

1. Fix the two small bugs (verify state, OpenSpec missing).
2. Decide which signals to keep as the kit's own warning lights: size limits, a test time budget, hotspots, decisions rewritten 3+ times.
3. Run this again before the next release and compare.
