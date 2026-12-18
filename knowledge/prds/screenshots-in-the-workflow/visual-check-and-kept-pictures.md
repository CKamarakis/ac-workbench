---
title: Visual check and kept pictures
status: Building
part-of: screenshots-in-the-workflow
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
change: visual-check
---

<!-- One part of a bigger PRD. The parent holds Problem, Users, Goals and Out of scope; this part holds only what one change builds. Keep it short. -->

## Scope

The visual check after building, and keeping 1 to 3 pictures per change at archive. Mockups and the docs page are other parts. Only for projects of type `web-ui`.

## Requirements

### Visual check after building
- Given a change that builds or changes a screen, when apply starts, then Claude asks once whether to run a visual check at the end.
- Given a change with no screen (back end, scripts, docs), when apply starts, then Claude asks nothing and takes no pictures.
- Given it's unclear whether a change touches a screen, when apply starts, then Claude asks the same one question.
- Given the user chose the check, when the build is done, then Claude opens each changed screen at desktop and phone width and takes a picture of each.
- Given a picture shows a clear layout mistake (overlap, broken layout, cut-off text), when Claude reviews it, then Claude fixes it and takes the picture again.
- Given a screen doesn't match the spec, when Claude reviews it, then Claude lists the mismatch on the local page and changes nothing, so the user decides.
- Given something that is a matter of taste, when Claude reviews the pictures, then Claude asks the user and doesn't change it on its own.
- When the check ends, then a local page opens with the desktop and phone pictures, a caption for each, and the list of what Claude fixed.
- Given the app can't run (no dev server, missing settings), when the check starts, then Claude says why and the build ends as usual.
- Given a screen behind a login, when the check opens it, then Claude logs in with the project's test account, without showing the password.
- When the user asks for a visual check at any time ("check how it looks"), then it runs the same way.
- The check runs before verify, so its fixes get verified once.
- Working pictures are never committed.

### Pictures kept with a change
- Given a change with pictures, when it's archived, then Claude shows them and the user picks 1 to 3 to keep, or none.
- Given the repository is public, when the user picks pictures to keep, then Claude says they will be public once pushed.
- Kept pictures are saved small, in the change's archive folder.
- Given a change with no pictures, when it's archived, then nothing is asked.

## Done when

- Tried on two changes that build screens, in a copy of Acme: the user reports no layout mistake the check should have caught.
- The trial reports tokens and minutes per check, so the user can set the cost limit.
- A change with no screen gets no question and no pictures.
- `npm test`, `npm run evals` and `npm run smoke` pass.

## Open questions

- None.
