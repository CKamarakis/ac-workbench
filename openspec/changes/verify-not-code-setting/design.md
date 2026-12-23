# Design

## Decisions

### D1. A project setting, not a longer built-in list
`evals/*/runs` is how this repo is laid out, not how kit projects are. So the kit's own list stays as it is, and a project adds its paths in `.claude/kit.json` under `verify.not_code`. `.claude/` is already left out, so editing the setting never trips the gate by itself.
- **Trade-off:** a project can leave out real code by mistake. The setting is in the repo, so a review sees it, and D2 refuses entries that could reach outside the project or act as git options.

### D2. Entries are checked before git sees them
Each entry must be a non-empty string, relative, with no `..` segment and not starting with `-` or `:`. It is passed to git as a glob pathspec (`:(glob)<entry>` and `:(exclude,glob)<entry>`), where `*` stays within one folder level and `**` crosses levels. A refused entry is ignored, and the run prints `verify.not_code: ignored "<entry>" (<why>)`.

### D3. Changing the setting after verify
The fingerprint at archive uses the setting as it is then. Adding an entry after verify can therefore change the fingerprint and block once, and a new verify run clears it. That's rare, and safer than storing the setting in the report.
