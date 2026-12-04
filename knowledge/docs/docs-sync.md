---
title: Update the plan to match what was built
---

## In short
Before a change is closed, the docs sync compares its specs and design with what was actually built, and offers to write in what's missing. It also asks you about built behavior you may not want.

## You use it when
- You run `/kit:verify`. The docs sync is part of it.
- The build made choices or changes that the plan never mentioned.

## Key points
- Nothing is written without your yes, one item at a time. Each item is kept in the change's decision record.
- It never blocks the archive.
- It flags anything that changes what you see in an unplanned way, or could lose or hide your data, and asks whether that's what you want.
- It lists packages added during the build that the plan never mentioned, and asks whether to keep them.

## How it works, roughly
Runs inside `/kit:verify`, before archive. It reads the build's apply receipt, the commits since the docs were last edited, the diff and dependency changes, sorts each item (behavior, decision with depth, how the build ran), and writes only what you say yes to.

## Why

- **Docs sync sources**: archive turns a change's specs into the living record, so whatever is wrong at archive becomes the record. On Acme the docs stopped 29 code commits before the build ended. It runs inside `/kit:verify` because the user asked for it there, and verify runs right before archive.
- **Sort what was built**: every item in the build's notes must end up either proposed or left out, and the verify script refuses a summary that misses any. In a live trial the docs sync dropped 4 of 20 items without saying so, including a visible change.
- **Foundation card proposals**: cards are only proposed in a project that has `knowledge/docs/`. A small project may never need the docs, so nothing docs-related happens until `/kit:docs` creates that folder.
