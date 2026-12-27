# Proposal

## Why

After an archive the kit often doesn't offer to close, so the user has to remember it and sometimes forgets. Once a change is archived, `/kit:next` goes straight to the PRD question or the roadmap, and nothing checks whether the work was committed, merged back and its worktree removed.

Source: `knowledge/notes/2026-12-27-offer-archive-and-close-when-work-is-done.md` and `knowledge/explore/offer-close-after-archive.md`.

## What Changes

- Right after an archive finishes, the agent asks "Close it now?" and runs `/kit:close` itself on a yes. The user has no command to remember.
- `/kit:next` offers close before the PRD question, explores and the roadmap when the change archived last isn't closed yet.
- After a no, nobody asks again. `/kit:next` keeps one small line about it until the change is closed.
- `/kit:status` shows one line when the change archived last isn't closed yet, and nothing otherwise.
- "Not closed" means its files are still to be committed, its branch still to be merged back, or its worktree still to be removed. Work that only waits to be pushed doesn't count. A branch waiting on a pull request does.

```
 archive done --> "Close it now?" --yes--> /kit:close runs --> next on the roadmap
                        |
            +-----------+-----------+
            no                      not answered, or archived by hand
            v                       v
   one small line in next     /kit:next says it was archived and offers close first
```

Not included: a reminder when a session opens, and reacting when the user says something works.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `quality-gates`: the close message comes after the archive has finished, and asks instead of hinting.
- `change-close`: what counts as "archived but not closed".
- `skill-routing`: next offers close first, and the routing block tells the agent to ask and then run it.
- `project-status`: one line for a change that is archived but not closed.

## Impact

- `plugins/kit/hooks/` (`hooks.json`, `archive-gate.mjs`, a new after-archive hook)
- `plugins/kit/scripts/close.mjs`, `next.mjs`, `status.mjs`, `lanes.mjs`, and the next, status and close skills
- Tests, evals and the smoke test for the above. CHANGELOG and `plugin.json`.
- Existing projects get the hook, next and status with the kit update. The routing block wording needs a re-sync with `/kit:start`.
- No new dependency.
