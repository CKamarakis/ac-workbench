# ac-workbench

A personal Claude Code kit (marketplace repo, plugin `kit`). Public repo.

## Start every session here

1. Read the roadmap: `node plugins/kit/scripts/roadmap.mjs report --dir .` (files in `knowledge/roadmaps/`: north star, order, **Now**, Waiting on you; drift rules in `drift-log.md`).
2. Each session works on one track (a milestone or an explore; `node plugins/kit/scripts/roadmap.mjs track --dir .`). Several sessions can work on different tracks at once, each in its own worktree. The user's word wins: a switch or an off-track fix goes ahead without stopping, and gets one line (`roadmap.mjs note`), written before the fix is committed so both go in the same commit. Reorders and scope changes (adding, dropping or reshaping milestones) are the user's decision and get a drift entry.
3. Planning lives in OpenSpec (`openspec/changes/`). The roadmap and the OpenSpec change are updated together, in one commit.

## Rules

- **Kit and tools per project.** Never enable the kit, workflow plugins, MCPs or tool configs at user scope or in global config; only CLIs and plugin marketplaces are machine-wide (roadmap principle 2). `claude plugin install` defaults to `--scope user`, so always pass `--scope project`.
- **Never touch real projects for tests.** Use throwaway folders, or a copy of the project. Throwaway folders go in `../temp` (the `temp` folder next to this repo), never the system temp folder.
- **Real projects stay private.** The repo is public. A real project used for a test is "Acme" (or "the test app") in anything committed, commit messages included: never its name, features, file names or local paths. Detailed trial notes about it go in `private/` (gitignored); `evals/trials/` gets only the kit findings, about Acme. The pre-commit and commit-msg hooks block words listed in `.private-words` (gitignored, one per line, whole word); add any new real name there.
- **Before a tool becomes a default:** read its full docs, trial it, and record the verdict and evidence in `toolkit.yaml` (`npm run registry`).
- Mark anything not checked against official docs as **unverified**.
- **Smoke test:** when verifying a change that touches kit files, run `npm run smoke:check` and tell the user what it says. Before a release or tag, run `npm run smoke` (it must pass).
- **Tool updates:** after updating a tool (e.g. OpenSpec), run `npm run smoke`; when it passes, set that tool's `reviewed_version` in `toolkit.yaml` to the new version (it means "tested with") and run `npm run registry`. Read the release notes first for a major version.
- Commits pass the hooks: gitleaks (secrets) and the private-words check (`git config core.hooksPath .githooks`, once per clone).

## Commands

```bash
npm test                    # unit tests
npm run evals               # eval cases for every kit skill
npm run registry            # validate toolkit.yaml, write plugins/kit/data/toolkit.json, print lane map
npm run smoke               # whole kit end to end in a throwaway project, no AI (on request; ~20 s here)
npm run smoke:check         # kit files changed since the last passing smoke run: run recommended or not needed
```

Windows: `openspec`, `gh`, `jq`, `gitleaks` may not be on the agent's PATH. Kit scripts find them via `plugins/kit/scripts/locate.mjs`. Node runs through fnm, so `openspec` and other npm tools are on the normal PATH. Don't prepend `$env:APPDATA\npm`: it holds an old OpenSpec 2.3.0. In Git Bash, `$APPDATA` paths get mangled, so run npm installs from PowerShell.
