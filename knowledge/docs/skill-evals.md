---
title: Test cases for the kit's skills
---

## In short
Every kit skill comes with fixed test cases, so "this skill works" is a measured result, not a feeling. The results also back the kit's choices of which tools to keep.

## You use it when
- You change a kit skill and want to check it still does its job: `npm run evals`.
- You compare two tools or ways of working and need results side by side.
- You test the handoffs between the kit's steps by hand before a release, with `docs/test-sheet.md`.

## Key points
- A skill without test cases fails the eval check.
- Anything a script can check (files exist, commands succeed) is checked automatically. Quality is scored against named criteria, each with a pass or fail and a reason.
- Each run records the date, the setup, the results, the time taken and how often someone had to step in.
- The hand-run test sheet is used on a copy of a real project, called Acme, and that project's details stay out of the repo.

## How it works, roughly
Each kit skill has `evals/<skill>/cases.yaml`. Script checks run for real in a temporary sandbox, and judgment checks are scored per named criterion. Every run is saved, so runs can be compared.

## Why

- **Results can back a registry verdict**: no tool becomes a default without evidence. Eval runs and trials are that evidence.
