---
name: visual-check
description: Look at what was just built in a web app - open each changed screen at desktop and phone width with the Playwright CLI, take pictures, fix clear layout mistakes (overlap, broken layout, cut-off text) and take them again, ask about matters of taste, report mismatches with the spec without changing them, and show it all on one local results page. Runs at the end of apply when the user said yes to it at the start, before /kit:verify. Use when apply's visual check question was answered yes and the build is done, or when the user asks to check how it looks, see the screens, or take pictures of what was built.
---

# Kit visual check

Claude looks at the screens it just built, before the user does. **It fixes only clear layout mistakes.** Taste is asked, and a mismatch with the spec is reported, never changed (spec: visual-check).

```
apply starts ─► visual.mjs offer ─► ask once (only on "ask")
                                      │ yes
build done ─► dev server ─► log in ─► pictures (desktop 1280×800, phone 390×844)
                                      │
               layout mistake? fix ─► retake (at most twice per screen)
               taste? ask         mismatch with the spec? report only
                                      │
               manifest.json ─► visual.mjs page ─► open the results page ─► /kit:verify
```

Script, run from the project folder. If it prints `error:`, show it and stop.
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/visual.mjs" <start|offer|page|recommend|list|keep-mode|keep|visibility> --dir . [--change <name>] [--json]
```

## The question at the start of apply

The routing rule runs `visual.mjs offer --dir . --change <name>` at the start of `/openspec-apply-change`.
- **`no`:** ask nothing, take no pictures, and don't mention the check.
- **`ask`:** ask once, with **AskUserQuestion**: "Run a visual check when the build is done? Claude takes desktop and phone pictures of the changed screens and fixes clear layout mistakes. It uses extra tokens." Options: "Yes" and "No".
- Remember the answer for this apply. Don't ask again in the same build.

## Steps (when the build is done, or when the user asks)

1. **Which screens.** From the change's tasks, design and the files the build changed, list the screens to look at (a page, or a page that shows a changed part, such as the header). Name them in one line. When the user asked directly ("check how it looks"), take the screens from what they named or from the last change.
   - **At most 5 screens per check** (the cost limit, set from the Acme trial: about 217k tokens and 24 minutes for one mid-size change). More than 5: name the 5 that changed most, and ask with **AskUserQuestion** before checking the rest.
   - **Which change gets the pictures, and can the app run:** `visual.mjs start --dir . [--change <name>]`. It names the change: the active one, or the change archived last when none is active (say that in one line, since its pictures can still be kept by running `/kit:close` for it again). With several active it lists them: ask which, with **AskUserQuestion**, and pass it as `--change`.
2. **The app.** Reuse a dev server that is already running. When `start` says the app can't run, say its line and end (below). Otherwise start `npm run dev` in the background and wait until the page answers. **Stop only a server you started**, by its own task, at the end.
   - **Can't run** (no `dev` script, it fails to start, a setting is missing): say why in one line, take no pictures, write no page, and end. The build ends as usual. Don't try to fix the setup.
3. **Login.** For a screen behind a login, log in with the Playwright CLI using the test account that `.env.local` names (e.g. `KIT_TRIAL_EMAIL` / `KIT_TRIAL_PASSWORD`). Read the values from the file and **never print them**, in a command you show or in your message. Let the shell read the value, so it never appears in the command. In Bash (not PowerShell): `playwright-cli fill <ref> "$(grep '^KIT_TRIAL_PASSWORD=' .env.local | cut -d= -f2- | tr -d '\r' | sed 's/^["'\'']//; s/["'\'']$//')" >/dev/null 2>&1`. It drops a Windows line ending and surrounding quotes. **Always send `fill`'s output to `/dev/null`**: the CLI prints the value it typed (checked 2026-12-18). Check the login worked from the page's address or a snapshot instead. No test account named: say so and check only the screens that need no login.
4. **Pictures.** Save into `openspec/changes/<change>/visual/` (git-ignored, never committed). For each screen:
   ```bash
   playwright-cli open <url>            # once, then playwright-cli goto <url> for each next screen
   playwright-cli resize 1280 800
   playwright-cli screenshot --filename openspec/changes/<change>/visual/<screen>-desktop.jpg --type jpeg
   playwright-cli resize 390 844
   playwright-cli screenshot --filename openspec/changes/<change>/visual/<screen>-phone.jpg --type jpeg
   ```
   Name files `<screen>-desktop.jpg` and `<screen>-phone.jpg`, with `<screen>` in lowercase letters, digits and dashes. Use `--full-page` only when the changed part is below the fold. No `--hires`: pictures stay small.
5. **Look at each picture** (Read the file) and sort what you see:
   - **Layout mistake** (parts overlap, the layout is broken, text is cut off): fix the code, then retake that picture. Before you retake, rename the old one to `<screen>-<width>-before.jpg`, so the final picture keeps its name.
   - **At most two fix-and-retake rounds per screen** (design D9). Whatever is still wrong after the second retake goes under "still wrong" and is not fixed.
   - **Not the app's own layout:** a dev-only overlay (for example the Next.js dev badge in a corner) or the browser's own UI. Leave it, and don't count it as a mistake.
   - **Matter of taste** (a size, a colour, spacing that isn't broken): ask the user, all of them in one **AskUserQuestion** batch at the end. Change nothing without a yes.
   - **Doesn't match the spec** (the spec says the page shows something it doesn't, or the reverse): report it as a mismatch. **Never change it**, even when the fix looks small. The user decides.
6. **Manifest.** Write `openspec/changes/<change>/visual/manifest.json` with the final pictures only:
   ```json
   {
     "screens": [{ "name": "Settings", "caption": "The new settings page", "desktop": "settings-desktop.jpg", "phone": "settings-phone.jpg" }],
     "fixes": ["Save button no longer covers the last field on phone"],
     "mismatches": ["The spec says a Cancel link, the page has none"],
     "stillWrong": [],
     "taste": ["Heading size: asked, you kept it"]
   }
   ```
   Captions say what the screen shows, in plain words. Each fix says what was wrong and where, in one line.
7. **Results page.** Run `visual.mjs page --dir . --change <change>`. It prints the page's path and its `file:///` link. Give the link in your message too, so the user can open it again later. Open it on the user's computer: `start "" "<path>"` on Windows in Git Bash or cmd (`Start-Process "<path>"` in PowerShell), `open "<path>"` on macOS, `xdg-open "<path>"` on Linux.
8. **Keeping pictures, asked once now** so `/kit:close` doesn't ask again. Check who can see them first: `node "${CLAUDE_PLUGIN_ROOT}/scripts/visual.mjs" visibility --dir . --json`. When `warn` is true, put this in the question: the pictures kept will be public once pushed. Ask with **AskUserQuestion**: "When you close this change, which pictures should be kept with it?"
   - "Let Claude pick (Recommended)": up to 3, each with a reason, shown on this page at close. Nothing more is asked.
   - "Ask me at close": close shows Claude's pick and asks.
   - "Don't keep any".
   Save the answer: `visual.mjs keep-mode --dir . --change <change> --mode claude|ask|none`.
9. **Summary**, in a few bullets: the screens checked, what was fixed, the mismatches, anything still wrong, and the page's path. Note the tokens and minutes the check took when you can tell. Then go on to `/kit:verify`, so the fixes are verified once.

## Rules

- Only in a web-ui project, and only after a yes at the start of apply or a direct request.
- Fix layout mistakes only. Never change what the spec says, and never change taste without a yes.
- Working pictures and the page stay local. Keeping pictures happens in `/kit:close`, never here.
- Never print the test account's password. Stop only the dev server you started.
- Don't commit. The fixes are part of the build and get committed with it.
