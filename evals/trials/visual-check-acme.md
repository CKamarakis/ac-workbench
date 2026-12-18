# Trial: visual check and kept pictures on Acme (M27 part 1, 2026-12-18)

Change `visual-check` (tasks 3.1, 3.2). Test bed: a throwaway clone of Acme in `../temp`, no remote, its own `.env.local` and test account, kit loaded from the `visual-check` worktree with `--plugin-dir`. The real project was never touched. Acme details stay in `private/`.

## What ran

- The user planned and built one change that reworked one screen (four views of it) in a session in the copy, through `/kit:ready`, apply, `/kit:verify`, archive and `/kit:close`.
- Apply asked the visual check question at the start. The user said yes.
- The check ran after the last task and before verify.

## Results

| What | Result |
|---|---|
| Layout mistakes found and fixed | 4, all real, all on a 360 px touch phone (content wider than the screen, a line pushed onto two rows, a tab row past the edge, a hover style on the open tab) |
| Taste questions | 1, asked, answered by the user |
| Spec mismatches | 0 |
| Mistakes the user saw that the check missed | none reported |
| Final pictures | 7 (4 desktop, 3 phone) |
| Picture size, phone | 20 to 56 KB |
| Picture size, desktop | 52 to 126 KB. Busy pages are over the 50 KB target (design D2) |
| Time for the check, fixes included | 24 minutes |
| Tokens for the check | 71 model calls. 75k output, 142k new context written, 20.9M cached context read (the session was long, about 295k per call). 21 pictures read, about 1.4k tokens for a desktop picture and 0.4k for a phone picture (estimated from the image size) |
| Test password in the session logs | 0 times (checked in all three logs) |

## What the trial changed in the kit

- **Offer:** run on all 89 of Acme's changes. 88 got the question. The one "no" was a change that named only a page's tests, so tests now count as unclear and get the question. Library names such as `Node.js` are no longer read as file names.
- **Dev overlays:** a dev-only framework badge sat over part of the page. The skill now leaves dev-only overlays alone.
- **Keeping pictures at close**, from the user's feedback:
  - The user couldn't see the pictures in the terminal and had to pick from file names, in several long questions. Claude now recommends up to 3 with a reason each, the results page opens with them at the top and every picture's file name, and one question follows (keep these, pick my own, keep none).
  - The user didn't want to answer at every close. The keep choice is now asked once, at the end of the check (Claude picks, ask at close, keep none), with the public warning there.
  - The recommended pictures were first too small. They're now sized like the screens below, at most two to a row.

## Not covered

- A live session with a change that has no screen (task 3.2). Acme's past changes include none the offer answers "no" for, since nearly every Acme change touches a screen. The "no" path is covered by unit tests, eval cases and the smoke test (a project that isn't web-ui).
- A second screen change. The PRD's done-when asks for two. One full run, plus the close step run three times with the user's feedback, is the evidence here.

## Still open for the user

- **Cost limit (PRD goal):** set it from these numbers before release. One check on a mid-size change took 24 minutes and about 217k new tokens in a long session.
- **Desktop picture size:** up to 126 KB on busy pages. Options are a smaller desktop size, webp, or accepting it.
- **Loose end:** `/kit:close` run from the main checkout without naming the change picks the last archived change in the main checkout, not one archived in a worktree.
