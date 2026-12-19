## 1. Compare by content

- [x] 1.1 `smoke-check.mjs`: `fingerprint` hashes the kit files on disk, and `check` compares them with the record's files
- [x] 1.2 `smoke.mjs`: record the fingerprint taken when the run starts
- [x] 1.3 Older records without files compare by commit, as before
- [x] 1.4 Tests: a pass on uncommitted files counts, committing changes nothing, an edit, an added and a removed file count, an older record works
