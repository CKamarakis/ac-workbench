# Trial: reuse tech-debt-skill or Qlty for /kit:health? (2026-12-18)

The project-health-check PRD asked whether to build `/kit:health` or reuse an existing tool. Both were tried on a throwaway copy of this repository at v2.2.0 (`../temp/health-trial`), the commit where the by-hand health check (`knowledge/health/2026-12-18-ac-workbench.md`) had found two bugs.

## Tools

- **tech-debt-skill** ([github.com/ksimback/tech-debt-skill](https://github.com/ksimback/tech-debt-skill), MIT, commit 5a15c1c). One SKILL.md, read in full before use. Installed at project scope in the copy only. Run by a fresh agent following its protocol.
- **Qlty CLI** v0.682.0 (BSL). The Windows zip's SHA-256 matched the release. Windows Application Control blocked `qlty.exe`, and Qlty's docs say Windows support is still in development ([docs.qlty.sh/cli/quickstart](https://docs.qlty.sh/cli/quickstart)). **Not run.** It was not worked around.

## Results (tech-debt-skill)

- 30 findings: 0 critical, 1 high, 8 medium, 21 low. 11 "looks bad but is fine" items. Ran npm audit, madge and depcheck. knip was blocked by the same Windows policy.
- Cost: 164k tokens, 79 tool calls, about 15 minutes.
- **Found neither known bug** (verify re-run dropping fields, next.mjs advice when the openspec program is missing).
- **Found real problems the by-hand check missed**, checked in the code:
  - F01 (high): the archive gate never compared the verify report's commit with the code, so code changed after verify still archived as passed. Fixed in 2.2.1.
  - F02: a BOM before a note's or PRD's frontmatter hid it. Reproduced. Fixed in 2.2.1.
  - F05: `~/.claude/kit/projects.json` is written and never read.
  - F23: the gate allows the archive when the hook itself crashes. On purpose ("never break the session"), but silent.
- It named the hotspot files but didn't rank them by change frequency and size.

## Verdict

Neither replaces a kit-owned check, and the two approaches find different real problems.
- **Build our own** deterministic parts: warning lights, trends and the hotspot ranking. They give the same answer on the same commit and cost no tokens.
- **Borrow from tech-debt-skill** (MIT, credited) for the AI review: the "looks bad but is fine" list, quick wins, and marking findings resolved or new on a re-run.
- **Review wider than the top 5 hotspots.** F01 was in a file that was not a hotspot.
- Qlty stays out while it can't run on Windows.

## Second run: Acme, a web app (2026-12-18)

A throwaway copy of Acme (Next.js and TypeScript, about 63k lines of production code, 1,384 commits in 88 days, 89 archived changes). Details are kept privately.

- **tech-debt-skill:** 70 findings (6 high). It split the work across 4 subagents because the app is over its 50k-line limit. 119k tokens for the main agent, plus the subagents, which weren't counted. Its top finding was a real race in a lock helper that had already been fixed in a sibling file, with five copies of the pattern. It ran the app's linters, audit and 4,122 unit tests. It missed the app's earlier audit because it only looks for one at the repo root.
- **Measured parts:**
  - Hotspots ranked cleanly, and match the files the audit called hardest.
  - 15 requirements were changed by 3 or more archived changes. That's a useful "decisions keep changing here" signal, and it points at the same screens as the hotspots.
  - **"Came back" as the PRD defines it is useless:** 87 of 88 changes match, because a busy app touches the same files all the time. It needs a narrower rule, for example later changes that rewrite lines the change added.
  - Growth has no baseline when there are no tags and less than 90 days of history.
- **Verdict holds:** build the measured parts, and borrow tech-debt-skill's ideas for the AI review. For a big app the AI review needs splitting by area, as the skill does, and the token cost grows with it.
