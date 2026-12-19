---
id: M21
title: Code health
status: planned
notes:
  - notes/2026-11-20-project-health-docs-match-the-build-tests-cover-it-code-qual.md
  - notes/2026-11-20-research-tools-for-docs-drift-spec-to-test-tracing-and-code.md
---

A plain-words view of what needs refactoring or re-engineering, ranked by risk, for someone who doesn't read code

## Tasks

- [ ] T1 Explore: research existing tools first (2026-11-20 research), then a by-hand run on the user's projects, before building anything
- [ ] T2 When the dependency check isn't set, offer Dependabot and a 3-day wait on new npm versions (from M34, dropped 2026-12-19)

## Notes

- 2026-12-19 While building project-health-check: fixed the 5 kit bugs its first AI review found (start re-sync settings, git mv past the gate, verify on main, knowledge_dir pages, PRD parts folder), on the user's word
- 2026-12-19 Parked here from loose end L7: technical health checks in status, such as vulnerabilities
