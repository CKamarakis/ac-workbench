---
title: Screenshots in the workflow
status: Draft
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

When Claude builds or changes a screen, nobody looks at it until the user opens the app. Layout mistakes, such as overlapping parts, a broken phone layout or cut-off text, turn up later. The user has to find them, describe them in words and wait for a fix. While planning, Claude often describes a layout the user can't picture, so the user agrees to something they haven't seen. Once a feature ships, there's no picture of what it looked like, so the docs page explains features only in words.

Pictures have already helped in this project, both when Claude checked its own work and when it showed the user something they couldn't picture (`notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md`).

**The bet:** if Claude looks at its own screens and fixes the clear mistakes before verify, the user gets fewer layout mistakes to report and sees what was built without opening the app.

## Users

People building a web app with the kit, starting with the kit's owner. They judge the work by what they see on screen, not by reading the code. They want to know a screen looks right before they spend time testing it, and to remember later what a feature looked like.

## Goals and success measures

- **Goal:** Claude catches clear layout mistakes before the user sees the work, and the user sees what was built in one place, on desktop and phone.
- **Measure:** on the next two changes that build screens in a trial project, the user reports no layout mistake that the check should have caught (overlap, broken phone layout, cut-off text). Yes or no.
- **Must not get worse:**
  - Work without screens: no question, no pictures and no extra tokens.
  - Repository size: at most 3 small pictures kept per change, about 50 KB each (measured on Acme).
  - Privacy in a public repository: no picture is kept unless the user has seen it.

## Scope

**In:**
- A visual check after building, for work that has screens. One question when apply starts, and the user can ask for it at any time.
- Claude fixes the clear mistakes, asks about matters of taste, then shows the pictures and its fixes on one local page.
- Keeping 1 to 3 pictures per change when it's archived, after the user has seen each one.
- Mockups while planning, on request: a quick local page, not kept.
- The docs page shows the newest pictures per feature, with links to older ones.
- Assumption: projects of type `web-ui` only, since the pictures come from a browser.

**Out (and why):**
- Replacing the browser check in `/kit:verify`: it stays on request, for clicking through flows. The visual check looks at layout (user's decision, 2026-12-17).
- Pictures for work without screens: there's nothing to see.
- Pictures for older changes: they aren't filled in after the fact.
- Publishing pictures online: everything stays on the user's computer and in the repository.
- Keeping mockups: the planning text records what was decided.
- Automatic before and after comparison of pictures: nobody has asked for it.

## Requirements

### Visual check after building
- Given a change that builds or changes a screen, when apply starts, then Claude asks once whether to run a visual check at the end.
- Given a change with no screen (back end, scripts, docs), when apply starts, then Claude asks nothing and takes no pictures.
- Given the user chose the check, when the build is done, then Claude opens each changed screen at desktop and phone width and takes a picture of each.
- Given a picture shows a clear mistake (overlap, broken layout, cut-off text, or something that doesn't match the spec), when Claude reviews it, then Claude fixes it and takes the picture again.
- Given something that is a matter of taste, when Claude reviews the pictures, then Claude asks the user and doesn't change it on its own.
- When the check ends, then a local page opens with the desktop and phone pictures, a caption for each, and the list of what Claude fixed.
- Given the app can't run (no dev server, missing settings), when the check starts, then Claude says why and the build ends as usual.
- Given a screen behind a login, when the check opens it, then Claude logs in with the project's test account, without showing the password.
- When the user asks for a visual check at any time ("check how it looks"), then it runs the same way.
- The check runs before verify, so its fixes get verified once.
- Working pictures are never committed.

### Pictures kept with a change
- Given a change with pictures, when it's archived, then Claude shows them and the user picks 1 to 3 to keep, or none.
- Kept pictures are saved small, in the change's archive folder.
- Given a change with no pictures, when it's archived, then nothing is asked.

### Mockups while planning
- Given the user is exploring, writing a PRD or planning a change, when they ask to see what Claude means, then Claude makes a rough local page and opens it.
- The mockup isn't kept. What was decided goes into the planning text.

### Pictures on the docs page
- Given a feature with kept pictures, when the docs page is built, then the feature shows its newest pictures, with links to the older ones from earlier changes.
- Given a feature with no kept pictures, when the docs page is built, then it looks as it does today, with no empty space.

## UX notes and assets

The flow: apply asks once, Claude builds, takes pictures, fixes, and shows the local page. Then verify, then archive, where the user picks the pictures to keep. The docs page shows them from the next build on.

Pictures are taken with the Playwright CLI, which the kit already uses for the browser check (tested with 0.1.26). Logging in works like the browser check, with the test account named in `.env.local`.

## Risks

| Risk | How we'd notice | What we'd do |
|---|---|---|
| A kept picture shows real names or data in the public repository | The user sees every picture before it's kept | Don't keep it, or take it again with test data |
| The repository grows with pictures | Size of the archive folders | At most 3 per change, saved small |
| The check costs many tokens or a lot of time | Token counts in the trial | It's optional, and asked once. Measure it in the trial before release |
| Claude changes something the user liked | The list of fixes on the local page | Taste is asked about, never changed without a yes |
| The check can't reach a screen (login, missing data) | Claude says which screen it couldn't open | Show what it could reach and name the rest |

## Parts

Only when this PRD is built in parts, one change each (`new-prd --part-of <slug>` adds a row). Leave it empty otherwise.

| Part | Title |
|---|---|

## Open questions

- Kept pictures are public once pushed, since the repository is public. Should the PRD say so outright, and should the user be told at the moment of picking? Is the docs page itself published anywhere?
- What decides which feature a change's pictures belong to on the docs page: the user at archive, the spec the change touches, or something else? What happens when one change touches several features?
- How often have layout mistakes reached the user on recent screen changes, and what token or time cost per check would count as too much?
- Is the check limited to layout, with spec mismatches only reported, or may Claude fix them? When it's unclear whether a change touches a screen, does Claude ask?
- What does the kit actually change for mockups? If nothing, can it be a line of guidance instead of a requirement?

## Review findings

- kept: Scope (Out) / Goals | kept pictures are public once pushed, and the docs page may be published | Say so and warn when picking?
- kept: Requirements (docs page) | nothing ties a change's pictures to a feature | What decides the feature?
- kept: Problem / Goals | no baseline for layout mistakes and no cost limit | How often, and what cost is too much?
- kept: Requirements (visual check) | fixing spec mismatches goes beyond layout, and the screen test is unclear | Layout only? Ask when unsure?
- kept: Scope (mockups) | the kit may change nothing for mockups | Guidance instead of a requirement?
