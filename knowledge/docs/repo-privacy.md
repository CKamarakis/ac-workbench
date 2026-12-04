---
title: Keeping real project names out of the public repo
---

## In short
The repo's git hooks stop a commit that would publish the name or details of a real project used for testing. Real test projects are called "Acme" in anything committed.

## You use it when
- A commit is blocked and the message says a file or the commit message holds a private word.
- You are writing up a trial on a real project and need to know what can be committed.
- You add a new real name that must never reach the repo.

## Key points
- The words to block live in `.private-words`, a local list that git ignores, so the list itself is never published.
- A word only matches as a whole word, in any letter case. The block message names the file but never prints the word.
- Images are checked too: the text hidden inside PNG, JPEG and WebP files, not the picture itself.
- With no word list, the hook warns once and lets the commit through. A new worktree borrows the main checkout's list.

## How it works, roughly
The pre-commit hook checks the lines a commit adds, and the commit-msg hook checks the message. Deleting a line that holds a listed word is allowed. Detailed notes about a real project go in the ignored `private/` folder, and `evals/trials/` keeps only the kit findings, written about Acme.

## Why

- **Private words blocked at commit**: renaming things later doesn't help, because git history keeps every old version and the repo is public. So the check runs before each commit. It matches whole words, because matching any part of a word blocked longer words that happen to contain a short listed name. A missing list only warns, so a fresh clone can still commit.
- **Test projects named by alias**: the trial notes are evidence for the kit's tool choices, so the findings stay in the repo under the name Acme, and the details about the real project stay private.
- **Image metadata checked**: the first version only read text lines, and a screenshot slipped through carrying its editor's metadata. Pixels are skipped because compressed image data can contain the letters of a word by chance.
- **Private words checked in worktrees**: the word list is never committed, so a new worktree has none, and its commits went unchecked. The hook now reads the list from the main checkout.
