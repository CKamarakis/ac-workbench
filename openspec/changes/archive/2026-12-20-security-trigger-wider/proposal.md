# Proposal

Loose end: L53 (from the faster-verify verify, 2026-12-20)

## Why

Since kit 2.5.0, `/kit:verify` runs the security review only when a change looks risky (faster-verify D4). The trigger reads file names only, and it misses risky changes that the review should see:

- **Payments:** `payment`, `billing`, `stripe`, `checkout`, `webhook` files.
- **Browser security settings:** `cookie`, `cors`, `csrf`, `jwt`, `crypto`, `security` files.
- **Admin pages:** an `admin` folder or file.
- **CI and deploy files:** `.github/workflows/`, `Dockerfile`, `docker-compose`.
- **New packages:** a dependency added to a `package.json`. A new package is supply-chain risk, whatever the file names say.
- **Risky code in any file:** `child_process`, `eval(`, `new Function(`, `innerHTML`, `dangerouslySetInnerHTML`, `document.write(`. A file named `Card.tsx` can still run shell commands or inject HTML.

## What Changes

- **More words in the file-name pattern** (`SECURITY_PATHS`): the payment, browser-security and admin words, and the CI and deploy files.
- **New packages:** verify compares each changed `package.json` with the base commit and names any dependency that's new.
- **Risky code:** verify reads the lines the change adds (committed or not, plus new files) in code files, and names the risky patterns it finds, with the file.
- The reason in the report says which of these made the review needed.
- D4 stays: the run decides, never the agent, and a missing file list still means needed.

```
 changed files ──> file-name words ─────────────┐
               ──> package.json: new deps ──────┼──> needed (with why) / not needed
               ──> added lines: risky code ─────┤
 Safeguards ────> safety rated high ────────────┘
```

## Capabilities

### Modified Capabilities

- `quality-gates`: "Security review only for risky changes" covers payments, browser security, admin, CI and deploy files, new packages and risky code.

## Impact

- `plugins/kit/scripts/verify.mjs`: `SECURITY_PATHS`, `securityNeed`, and two helpers that read new packages and added lines.
- `plugins/kit/skills/verify/SKILL.md`: the list of what makes the review needed.
- Tests in `tests/kit/verify.test.mjs`.
- Kit 2.5.2, with a CHANGELOG entry.
