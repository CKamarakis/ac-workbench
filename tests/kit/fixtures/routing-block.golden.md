<!-- kit:routing:start -->
## Workflow routing (kit 0.0.0-test)

Managed by the kit: edits inside this block are replaced when `/kit:start` re-syncs.
Use one owner per phase. Only switch to an alternative when the change is big or risky, and say so.

| Phase | Use | Alternative |
|---|---|---|
| brainstorm | superpowers (no skill recorded) | - |
| artifacts | openspec (no skill recorded) | - |
| plan | openspec (no skill recorded) | superpowers (trial) |
| build | superpowers (no skill recorded) | - |
| verify | openspec (no skill recorded) | - |
| review | no owner yet, ask | - |
| close | openspec (no skill recorded) | - |

**Skip:**
- Don't use `superpowers:writing-specs` (superpowers)

**Tracks (several sessions at once):** each session works on one track, a roadmap milestone or an explore (`/kit:roadmap` shows or sets it). Stay on it: "next" means next for this track. The user's word wins at once: a switch, or a fix off the track, goes ahead without stopping or asking for a drift entry, and gets one line with `/kit:roadmap` (`note`), written before the fix is committed so both go in the same commit. When the track has no tasks left, ask the user what to pick.
**Next and status:** "what's next?", "where are we?" and "where does this change stand?" go to `/kit:next` (inside one item) or `/kit:status` (the whole project), not to OpenSpec's `/openspec` router: the kit's answer includes `/kit:ready`, `/kit:verify`, docs and the roadmap. A request for several workflow steps at once ("verify then archive") goes to `/kit:next` too, which runs them in order with the kit's own steps. Plain OpenSpec requests (write the next artifact, profiles, how OpenSpec works) can go to `/openspec` or the named OpenSpec skill.
<!-- kit:routing:end -->
