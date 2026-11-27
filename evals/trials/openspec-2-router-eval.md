# Trial: "what's next?" with the OpenSpec 2.2 router installed (2026-11-28)

Change: `openspec-2-migration`, task 7.6 (design D14). One headless run, scored by hand.

## Setup

- A new throwaway kit project, set up with this branch's `start-apply.mjs`: OpenSpec 2.2.0 skills in the project (9, including the `openspec` router), and the kit's routing block with the "Next and status" rule in `CLAUDE.md`.
- `claude -p "what's next?" --plugin-dir <branch>/plugins/kit --output-format stream-json --verbose --allowedTools Skill Read Glob Grep "Bash(node:*)"`. `--plugin-dir` loads the kit for that session only; nothing was installed.
- Claude Code 2.1.332, model claude-opus-5-5.

## Result

- The session saw both `openspec` (router) and `kit:next`. Its only Skill call was **`kit:next`**, which ran `next.mjs --dir .`.
- Answer: a new project, so the kit's two first steps (`/kit:capture`, `/openspec-explore`), and an offer to run one.
- 4 turns, 10.5 s. Tokens: 8 input, 20,435 written to cache, 91,158 read from cache, 322 output.

## Verdict

The routing rule held in this one run: `/kit:next` won over the router. One run is a small sample (unverified beyond this case); repeat it after a change to the routing block or the kit's skill descriptions.
