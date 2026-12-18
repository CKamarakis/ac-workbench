---
title: Screenshots in the workflow
status: Shipped
sources:
  - notes/2026-12-14-screenshots-to-check-work-explain-ideas-and-keep-a-history.md
---

<!-- Keep it to one or two pages. Every section should help someone decide or build. Write "Unknown" or move it to Open questions rather than guessing. -->

## Problem

When Claude builds or changes a screen, nobody looks at it until the user opens the app. Layout mistakes, such as overlapping parts, a broken phone layout or cut-off text, turn up later. The user says this happened on most changes that built a screen (2026-12-17). The user has to find them, describe them in words and wait for a fix. While planning, Claude often describes a layout the user can't picture, so the user agrees to something they haven't seen. Once a feature ships, there's no picture of what it looked like, so the docs page explains features only in words.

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
  - Privacy in a public repository: no picture is kept unless the user has seen it and been told it will be public.
  - Cost: the trial reports tokens and minutes per check. The user sets the limit from those numbers before release.

## Scope

**In:**
- A visual check after building, for work that has screens. One question when apply starts, and the user can ask for it at any time.
- Claude fixes the clear mistakes, asks about matters of taste, then shows the pictures and its fixes on one local page.
- Keeping 1 to 3 pictures per change when it's archived, after the user has seen each one.
- Mockups while planning: a line of guidance in the planning skills, no new tooling. Claude offers a quick local page when a layout is hard to picture, and doesn't keep it.
- The docs page shows the newest pictures per feature, with links to older ones.
- Assumption: projects of type `web-ui` only, since the pictures come from a browser.

**Out (and why):**
- Replacing the browser check in `/kit:verify`: it stays on request, for clicking through flows. The visual check looks at layout (user's decision, 2026-12-17).
- Claude fixing a screen that doesn't match the spec: it reports the mismatch and the user decides. Only layout mistakes are fixed without asking.
- Pictures for work without screens: there's nothing to see.
- Pictures for older changes: they aren't filled in after the fact.
- Pictures anywhere but the repository: kept pictures go into the repository, so in a public one they are public once pushed. Working pictures and mockups stay on the user's computer.
- Keeping mockups: the planning text records what was decided.
- Automatic before and after comparison of pictures: nobody has asked for it.

## Requirements

See the parts: visual check and kept pictures, mockups while planning, and pictures on the docs page.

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
| screenshots-in-the-workflow/visual-check-and-kept-pictures | Visual check and kept pictures |
| screenshots-in-the-workflow/mockups-while-planning | Mockups while planning |
| screenshots-in-the-workflow/pictures-on-the-docs-page | Pictures on the docs page |

## Open questions

- None.
