---
change: change-reports
date: 2026-12-06
mode: short
categories: Added, Changed, Feature, Docs
---
# Reports of what a change built, and a Reports tab

## What
A new `/kit:report` drafts a short or detailed report of one change in the chat: what was built, why, what you should know, what's still open and how it was checked. Say keep and it's saved as `report.md` and shown in a new Reports tab on the docs page. Capability pages now open with a plain title and a short intro.

## Why
Before archiving you wanted to read what was built and push back first. Until now that meant opening five files and the git log. A first-time reader also couldn't tell what each capability was for.

## You should know
- `keep` is strict. It refuses a draft that misses a section, has counted categories that don't match the specs, or belongs to an active change that hasn't passed verify. The skill handles this for you, but a hand-written draft must follow the format.
- The verify reviews led to more than the plan described: a search match opens the Detailed view, the search and filter live in the page address, `/` jumps to the search, and a link moves the focus (on a phone it scrolls past the list). Report links now use the folder name, for example `#report/2026-12-06-change-reports`.

## Still open
Nothing.

## How it was checked
801 unit tests, the smoke test (65 steps), a security, code, spec and UI review with all 30 findings fixed, and your OK before merge.

## Capabilities
- change-reports
- living-docs
- kit-self-test
