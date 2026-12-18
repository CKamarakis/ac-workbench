## 1. Gate

- [x] 1.1 Record the archive gate's code-after-verify check in the quality-gates spec
- [x] 1.2 Accept only an object id from the report before it reaches git (a crafted `--output=` value would be read as a git option)
- [x] 1.3 Replace the commit comparison with a code fingerprint (review finding: verified-but-uncommitted code was blocked, plus merges, subfolder projects and new files)
- [x] 1.4 Leave out what verify's own later steps and the kit write (`.claude/`, `.gitignore`, `.impeccable/`, `PRODUCT.md`, `DESIGN.md`, a custom knowledge folder); one scratch index per run, its lock removed; start from a copy of the real index (smoke test and second review)
