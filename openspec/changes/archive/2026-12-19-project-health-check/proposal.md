# Proposal

PRD: knowledge/prds/project-health-check.md @ 56e3390

## Why

People who build with Claude can't tell what condition their project is in: tests pass, but nobody sees which parts keep changing, whether decisions keep being rewritten, or when it's time to refactor. The kit checks one change at a time (`/kit:verify`), never the whole project over time. The by-hand check of 2026-12-18 and two trials (`evals/trials/health-check-reuse.md`) showed the measured signals are cheap and useful, and an AI review finds real bugs the measured part can't.

## What Changes

- New `/kit:health` skill and `health.mjs` script. Read-only on the project: it writes one page, `knowledge/health/<date>.md`, and nothing else.
- **Measured part (no AI, no tokens):** warning lights (tests, smoke test, dependency audit, secrets hook, verify reports, size limit, test time budget), trends (growth, changes that came back, requirements rewritten 3+ times) and the top 5 hotspots. Same commit, same result.
- **AI review, on a yes:** a new read-only agent `kit:health-reviewer` reviews the hotspots plus the files the project's checks rely on, split by area on large apps, after a token estimate. Every claimed bug is checked in the code before it reaches the page. Quick wins, a "looks bad but is fine" list, and resolved/open/new marks on a re-run (ideas from tech-debt-skill, MIT, credited).
- **Over time:** each page saves its numbers, so the next page says what got better or worse.
- **Privacy:** pages are git-ignored by default, a setting commits them. No usage data is collected.
- `/kit:next` mentions the check when the last page is more than 30 days old. The routing block offers it once before a release.
- Fixes worth doing are offered once as loose ends.

```
/kit:health
   |
health.mjs measure ---> lights, trends, hotspots (git + kit files, no AI)
   |
token estimate ---> yes? ---> kit:health-reviewer (per area on large apps)
   |                               |
   |                    each claimed bug checked in the code
   v                               v
health.mjs page ---> knowledge/health/<date>.md (+ compared with the last page)
   |
loose ends offered once
```

## Capabilities

### New Capabilities
- `project-health`: the health check of a whole project: what it measures, the AI review, the page, comparison over time, privacy.

### Modified Capabilities
- `skill-routing`: one added requirement, the routing block offers `/kit:health` once before a release.

## Impact

- New: `plugins/kit/scripts/health.mjs`, `plugins/kit/skills/health/SKILL.md`, `plugins/kit/agents/health-reviewer.md`, tests, eval cases, a smoke step.
- Changed: `plugins/kit/scripts/next.mjs` (a summary line), `plugins/kit/scripts/lanes.mjs` (routing line), `toolkit.yaml` lane map entry, README skill list, CHANGELOG, `plugin.json`.
- Runs the project's own `npm test` and `npm audit`. `npm audit` sends the dependency list to the npm registry, like `npm install` does (see design D3).
