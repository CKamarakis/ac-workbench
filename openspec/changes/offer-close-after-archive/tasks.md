# Tasks

## 1. Ask right after the archive

- [ ] 1.1 In a throwaway kit project under `../temp`, check that a PostToolUse hook's `additionalContext` reaches the agent on Windows, for Bash and PowerShell, and doesn't run after a failed command. Write the result in `evals/trials/`. If it fails, stop and go back to the design
- [ ] 1.2 Add failing tests in `tests/kit/hooks.test.mjs` for the after-archive scenarios in the quality-gates spec, including a move written with variables, a failed archive, the archive skill's first step and a plain listing of the archive
- [ ] 1.3 Add the after-archive hook and register it in `hooks.json`, take the close part out of `archive-gate.mjs`, and see the tests from 1.2 pass with the open decision reminders unchanged
- [ ] 1.4 Change the after-archive line in the routing block (`lanes.mjs`) to ask and then run close, with a test in `lanes.test.mjs`

## 2. Next and status

- [ ] 2.1 Add failing tests in `close.test.mjs` for each "Archived but not closed" scenario, then the read-only function in `close.mjs`, with git asked only about the newest archive date, and see them pass
- [ ] 2.2 Add failing tests in `next.test.mjs` for the "Close before the next item" scenarios, then the step and the reminder line in `next.mjs`, and see them pass. Update the next skill to offer it and run close on a yes
- [ ] 2.3 Add failing tests for the "A no to closing is remembered" scenarios, then the command that records a no and next's reminder line, and see them pass. The after-archive message, the routing line and the next skill all name the command
- [ ] 2.4 Time `/kit:next` before and after on this repo and note both numbers in the change
- [ ] 2.5 Add failing tests in `status.test.mjs` for the status line scenarios, then the line in `status.mjs` and its skill, and see them pass

## 3. Check it as a whole

- [ ] 3.1 Add eval cases: after an archive the agent asks once and runs close on a yes, after a no nobody asks again, and next offers close before the roadmap. `npm run evals` passes
- [ ] 3.2 Extend the smoke test: archive in the throwaway project, see the close message and next's close step, then see both gone after the commit. `npm run smoke` passes
- [ ] 3.3 Bump `plugin.json`, add the CHANGELOG entry (with the re-sync note), and see `npm test` pass

## Workflow follow-up

- Verify and archive this change, and see whether the close question comes up by itself.
