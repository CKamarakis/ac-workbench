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
