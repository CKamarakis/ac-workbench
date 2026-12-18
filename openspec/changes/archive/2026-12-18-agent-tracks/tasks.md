## 1. Roadmap helper

- [x] 1.1 `track` command: show, `--set`, `--clear`; `resolveTrack` (D1, D2); refuse unknown IDs
- [x] 1.2 `note --id` and `now --id` under the milestone's Notes; report lists Now lines per milestone (D5)
- [x] 1.3 `roadmaps/.gitattributes` with `drift-log.md merge=union` on `new` and drift appends (D6)

## 2. Next and status

- [x] 2.1 next: track-aware changes and roadmap step, last-task and out-of-tasks lines, ask when unknown (D3, D4)
- [x] 2.2 status: `track` in the output, its Now row first and marked

## 3. Skills, routing and policy

- [x] 3.1 Skills next, status, roadmap: track question, `track`/`note`/`now --id` commands, user's word wins
- [x] 3.2 Routing block rule (D7); this repo's CLAUDE.md and drift-log rules rewritten to match

## 4. Check and release

- [x] 4.1 Unit tests for track, note, Now per milestone, gitattributes, next and status with a track
- [x] 4.2 `npm test`, `npm run smoke`; plugin.json 2.3.0 and CHANGELOG
